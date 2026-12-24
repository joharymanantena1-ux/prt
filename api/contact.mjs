// Vercel serverless proxy for the contact form.
//
// Why: posting directly from the browser to Apps Script needs `no-cors` (Google
// sends no CORS headers), which makes the response opaque AND drops the body on
// Google's 302 redirect — so the front could only *assume* success. Routing
// through this same-origin function removes CORS entirely: the browser POSTs
// here, and we relay to Apps Script server-side where the redirect + response
// are followed normally, so we can return the REAL result to the client.
//
// Rule: never answer "success" for a message that was not relayed.
//
// Config: set GOOGLE_SCRIPT_URL in the Vercel project (Settings → Environment Variables).
// Falls back to the build-time VITE_GOOGLE_SCRIPT_URL if present.
// Set CONTACT_SECRET too, the same value as in the Apps Script properties: the
// script refuses every call that does not carry it. Without it, nothing is sent.

import { createHmac } from "node:crypto";

const MAX_BODY_BYTES = 64 * 1024;
const LIMITS = { name: 120, email: 254, subject: 200, message: 10000 };

// Same rule in Code.gs: a short secret could be guessed.
const MIN_SECRET = 32;

// Google usually answers in 2 to 5 s. The browser waits a little longer (25 s,
// see ContactSection) so that the visitor reads this answer, not a cut-off.
const UPSTREAM_TIMEOUT_MS = 20_000;

// First barrier only: this memory belongs to one server instance. The limits
// shared by every instance, per visitor and in all, live in
// google-apps-script/Code.gs.
const WINDOW_MS = 10 * 60 * 1000;
const MAX_PER_IP = 5;
const MAX_TOTAL = 30;
const recent = []; // { who, at }, `who` being a fingerprint, never an address

const json = (status, body, headers = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
      ...headers,
    },
  });
const fail = (status, reason, headers) =>
  json(status, { result: "error", reason }, headers);

// Reads the body by pieces and stops at the limit: the announced size can lie.
async function readBody(request) {
  const chunks = [];
  let size = 0;
  for await (const chunk of request.body ?? []) {
    size += chunk.length;
    if (size > MAX_BODY_BYTES) return null;
    chunks.push(chunk);
  }
  return Buffer.concat(chunks).toString("utf8");
}

// Control characters have no place in a message, except tab and line breaks.
const CONTROL = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/;

const text = (value) => (typeof value === "string" ? value.trim() : "");

// A cell starting with = + - or @ is read as a formula by Google Sheets, and by
// Excel after an export, where the wide forms and a leading apostrophe count too.
// An apostrophe tells Sheets to keep it as plain text (it is not shown).
const FORMULA = /^'*\s*[=+\-@\uff1d\uff0b\uff0d\uff20]/;
const asPlainText = (value) => (FORMULA.test(value) ? `'${value}` : value);

// No quote, comma, bracket or space: the address ends up in a link.
const EMAIL = /^[^\s@"(),:;<>[\\\]=+-][^\s@"(),:;<>[\\\]]*@[^\s@"'(),:;<>[\\\]]+\.[^\s@"'(),:;<>[\\\]]+$/;

// One home or phone owns a whole /64 in IPv6: counting single addresses would let
// it change at will.
function network(ip) {
  if (!ip.includes(":") || ip.includes(".")) return ip;
  const [start, end] = ip.toLowerCase().split("::");
  const groups = start ? start.split(":") : [];
  if (end !== undefined) {
    const rest = end ? end.split(":") : [];
    while (groups.length + rest.length < 8) groups.push("0");
    groups.push(...rest);
  }
  return groups
    .slice(0, 4)
    .map((group) => parseInt(group, 16).toString(16))
    .join(":");
}

// Who writes, for the limits only: a fingerprint made with the secret key, here
// and at Google. The address itself is never kept, sent or logged.
const fingerprint = (ip, secret) =>
  createHmac("sha256", secret).update(ip).digest("hex").slice(0, 32);

// Fingerprints are forgotten after ten minutes, even if nobody writes again.
const forget = () => {
  while (recent.length && Date.now() - recent[0].at >= WINDOW_MS)
    recent.shift();
};

function isRateLimited(who) {
  forget();
  if (
    recent.length >= MAX_TOTAL ||
    recent.filter((entry) => entry.who === who).length >= MAX_PER_IP
  )
    return true;
  recent.push({ who, at: Date.now() });
  setTimeout(forget, WINDOW_MS).unref();
  return false;
}

// Browsers always send Origin on a POST: another site's page is refused, and so
// is a script that sends none.
function isForeignOrigin(request) {
  const origin = request.headers.get("origin");
  if (!origin) return true;
  const host =
    request.headers.get("x-forwarded-host") || request.headers.get("host");
  try {
    return !host || new URL(origin).host !== host;
  } catch {
    return true;
  }
}

export async function POST(request) {
  const scriptUrl =
    process.env.GOOGLE_SCRIPT_URL || process.env.VITE_GOOGLE_SCRIPT_URL || "";
  const secret = process.env.CONTACT_SECRET || "";
  if (!scriptUrl || secret.length < MIN_SECRET) {
    console.error("contact: GOOGLE_SCRIPT_URL or CONTACT_SECRET is missing");
    return fail(500, "endpoint_not_configured");
  }
  if (isForeignOrigin(request)) return fail(403, "forbidden");

  // An HTML form of another site cannot send JSON.
  if (!/^application\/json\b/i.test(request.headers.get("content-type") ?? ""))
    return fail(415, "bad_type");

  if (Number(request.headers.get("content-length")) > MAX_BODY_BYTES)
    return fail(413, "too_long");
  const raw = await readBody(request);
  if (raw === null) return fail(413, "too_long");

  let data;
  try {
    data = JSON.parse(raw);
  } catch {
    return fail(400, "bad_json");
  }
  if (!data || typeof data !== "object" || Array.isArray(data))
    return fail(400, "bad_json");

  // Bot trap. Neutral name on purpose: the former "company" field was filled in
  // by browsers, and those visitors' messages were lost behind a "thank you".
  if (text(data.hp_ref)) return fail(422, "rejected");

  const fields = {
    name: text(data.name).replace(/\s+/g, " "),
    email: text(data.email),
    subject: text(data.subject).replace(/\s+/g, " "),
    message: text(data.message),
  };
  if (!fields.name || !fields.email || !fields.message)
    return fail(422, "missing_fields");
  if (Object.entries(LIMITS).some(([key, max]) => fields[key].length > max))
    return fail(422, "too_long");
  if (Object.values(fields).some((value) => CONTROL.test(value)))
    return fail(422, "bad_characters");
  if (!EMAIL.test(fields.email)) return fail(422, "bad_email");

  // Written by Vercel: the visitor cannot choose it.
  const visitor = fingerprint(
    network(request.headers.get("x-real-ip") || "unknown"),
    secret,
  );
  if (isRateLimited(visitor))
    return fail(429, "rate_limited", {
      "Retry-After": String(WINDOW_MS / 1000),
    });

  try {
    // Relay server-side. fetch follows the 302 redirect and keeps the body, so
    // Apps Script's doPost runs and we can read its JSON verdict. The signal
    // also covers reading the body.
    const res = await fetch(scriptUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        secret,
        visitor,
        name: asPlainText(fields.name),
        email: fields.email,
        subject: asPlainText(fields.subject),
        message: asPlainText(fields.message),
      }),
      redirect: "follow",
      signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
    });

    let parsed;
    try {
      parsed = JSON.parse(await res.text());
    } catch (error) {
      if (error?.name === "TimeoutError") throw error;
      // Non-JSON body from Apps Script → a failure, not a fake success.
      console.error("contact: unexpected answer from Apps Script", res.status);
      return fail(502, "upstream_error");
    }

    if (parsed?.result === "success") return json(200, { result: "success" });
    if (parsed?.reason === "rate_limited") return fail(429, "rate_limited");
    // Details stay in the server logs, never in the answer.
    console.error("contact: Apps Script refused the message", parsed?.reason);
    return fail(502, "upstream_error");
  } catch (error) {
    if (error?.name === "TimeoutError") return fail(504, "timeout");
    console.error("contact: relay failed", error);
    return fail(502, "upstream_error");
  }
}

export function GET() {
  return fail(405, "method_not_allowed");
}
