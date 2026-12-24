import { test, expect } from "@playwright/test";
import { createHash, createHmac } from "node:crypto";
import { readFileSync } from "node:fs";
import { createServer, type Server } from "node:http";
import vm from "node:vm";
import { POST } from "../api/contact.mjs";

/* La vraie fonction serveur, avec un faux script Google local : aucun message
   réel ne part. */
const good = {
  name: "Jeanne Test",
  email: "jeanne@example.com",
  subject: "Un poste",
  message: "Bonjour",
};
/* Un secret de test, sans rapport avec le vrai. */
const SECRET = "secret-de-test-".repeat(3);
let server: Server;
let received: Record<string, string>[] = [];
let answer = '{"result":"success"}';
let ip = 0;

const send = (body: unknown, headers: Record<string, string> = {}) =>
  POST(
    new Request("https://site.test/api/contact", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        host: "site.test",
        origin: "https://site.test",
        "x-real-ip": `10.0.0.${++ip}`,
        ...headers,
      },
      body: typeof body === "string" ? body : JSON.stringify(body),
    }),
  );
const verdict = async (response: Response) => [
  response.status,
  (await response.json()).reason,
];

test.beforeAll(async () => {
  server = createServer((request, response) => {
    let body = "";
    request.on("data", (chunk) => (body += chunk));
    request.on("end", () => {
      received.push(JSON.parse(body));
      response.end(answer);
    });
  });
  await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
  const { port } = server.address() as { port: number };
  process.env.GOOGLE_SCRIPT_URL = `http://127.0.0.1:${port}/exec`;
  process.env.CONTACT_SECRET = SECRET;
});
test.afterAll(() => {
  Date.now = clock;
  delete process.env.GOOGLE_SCRIPT_URL;
  delete process.env.CONTACT_SECRET;
  server.closeAllConnections();
  server.close();
});
/* Un quart d'heure passe entre deux tests : les compteurs repartent de zéro. */
const clock = Date.now;
let passed = 0;
test.beforeEach(() => {
  passed += 15 * 60 * 1000;
  Date.now = () => clock() + passed;
  received = [];
  answer = '{"result":"success"}';
});

test("a company name never blocks a message; the trap never says thank you", async () => {
  expect((await send({ ...good, company: "Acme" })).status).toBe(200);
  expect(received).toHaveLength(1);
  expect(await verdict(await send({ ...good, hp_ref: "x" }))).toEqual([
    422,
    "rejected",
  ]);
  expect(received).toHaveLength(1);
});

test("formulas are relayed as plain text and unsafe addresses refused", async () => {
  await send({
    name: '=IMPORTXML("https://evil.test")',
    email: "o'brien+jobs@example.co.uk",
    subject: "+1",
    message: "@SUM(A1)\n=2",
  });
  expect(received[0]).toEqual({
    secret: SECRET,
    visitor: expect.stringMatching(/^[0-9a-f]{32}$/),
    name: `'=IMPORTXML("https://evil.test")`,
    email: "o'brien+jobs@example.co.uk",
    subject: "'+1",
    message: "'@SUM(A1)\n=2",
  });
  for (const email of ['a"&A1&"@b.co', "=a@b.co", "a@b", "a b@c.co"])
    expect(await verdict(await send({ ...good, email }))).toEqual([
      422,
      "bad_email",
    ]);
  expect(received).toHaveLength(1);
});

test("only a small, well-formed JSON message is accepted", async () => {
  for (const type of ["text/plain", "application/x-www-form-urlencoded", ""])
    expect(await verdict(await send(good, { "Content-Type": type }))).toEqual([
      415,
      "bad_type",
    ]);
  for (const body of ["null", "[]", '"text"', "12"])
    expect(await verdict(await send(body))).toEqual([400, "bad_json"]);
  // Un nombre ou un objet à la place d'un texte ne passe pas.
  expect(
    await verdict(await send({ ...good, message: { a: 1 }, name: 3 })),
  ).toEqual([422, "missing_fields"]);
  expect(await verdict(await send({ ...good, name: "a\u0000b" }))).toEqual([
    422,
    "bad_characters",
  ]);
  for (const [field, size] of Object.entries({ name: 121, subject: 201 }))
    expect(
      await verdict(await send({ ...good, [field]: "a".repeat(size) })),
    ).toEqual([422, "too_long"]);
  expect(received).toEqual([]);

  // Une taille annoncée fausse ne suffit pas : la lecture s'arrête à la limite.
  let sent = 0;
  const endless = new ReadableStream({
    pull(controller) {
      sent += 16384;
      controller.enqueue(new Uint8Array(16384).fill(97));
    },
  });
  const response = await POST(
    new Request("https://site.test/api/contact", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "content-length": "10",
        origin: "https://site.test",
        host: "site.test",
      },
      body: endless,
      duplex: "half",
    } as RequestInit),
  );
  expect(await verdict(response)).toEqual([413, "too_long"]);
  expect(sent).toBeLessThan(200_000);
  expect(
    (await send({ ...good, message: "Une ligne\n\tet une autre" })).status,
  ).toBe(200);
});

test("only the site's own pages can send a message", async () => {
  for (const origin of [
    "https://evil.test",
    "https://site.test.evil.test",
    "https://site.test:8443",
    "null",
    "",
  ])
    expect(await verdict(await send(good, { origin })), origin).toEqual([
      403,
      "forbidden",
    ]);
  expect(received).toEqual([]);
  expect((await send(good)).status).toBe(200);
  // Derrière Vercel, l'adresse publique est dans x-forwarded-host.
  const proxied = { host: "internal", "x-forwarded-host": "site.test" };
  expect((await send(good, proxied)).status).toBe(200);
});

test("no text can become a formula in the sheet, whatever its first sign", async () => {
  const tricks = [
    '=HYPERLINK("https://evil.test";"clic")',
    "+1+1",
    "-2+3",
    "@SUM(A1:A9)",
    "'=1+1",
    "\uff1d1+1",
    "\uff0b1",
  ];
  for (const text of tricks) {
    received = [];
    await send({ ...good, name: text, subject: text, message: text });
    const { rows, post, mails } = loadScript();
    // Le trajet complet, puis un appel direct au script.
    expect(post(received[0]).result).toBe("success");
    expect(post({ ...good, name: text, message: ` ${text}` }).result).toBe(
      "success",
    );
    for (const row of rows)
      for (const cell of row.slice(1) as string[])
        expect(cell, text).not.toMatch(/^\s*[=+\-@\uff1d\uff0b\uff0d\uff20]/);
    expect(rows[0][1]).toBe(`'${text}`);
    // Dans l'email, le texte d'origine.
    expect(mails).toHaveLength(2);
  }
  // Un texte ordinaire n'est pas touché.
  await send({ ...good, message: "L'équipe a = besoin de moi" });
  expect(received.at(-1)!.message).toBe("L'équipe a = besoin de moi");
});

test("nothing leaves the site without the shared secret", async () => {
  try {
    for (const value of ["", "court"]) {
      process.env.CONTACT_SECRET = value;
      expect(await verdict(await send(good))).toEqual([
        500,
        "endpoint_not_configured",
      ]);
    }
  } finally {
    process.env.CONTACT_SECRET = SECRET;
  }
  expect(received).toEqual([]);
  // Un refus de Google ne montre rien au visiteur.
  answer = '{"result":"error","reason":"forbidden"}';
  const response = await send(good);
  expect(response.status).toBe(502);
  expect(await response.text()).toBe(
    '{"result":"error","reason":"upstream_error"}',
  );
});

test("Code.gs refuses every call without the right secret", () => {
  const script = loadScript();
  for (const secret of [
    undefined,
    null,
    "",
    "faux",
    SECRET.slice(1),
    `${SECRET}x`,
    SECRET + SECRET,
    [SECRET],
  ])
    expect(script.post({ ...good, secret })).toEqual({
      result: "error",
      reason: "forbidden",
    });
  // Pas encore réglé, ou trop court : tout est refusé, même la bonne valeur.
  for (const secret of ["", "court"])
    expect(loadScript({ secret }).post({ ...good, secret }).reason).toBe(
      "forbidden",
    );
  expect(script.rows).toEqual([]);
  expect(script.mails).toEqual([]);
  expect(script.post(good).result).toBe("success");
});

test("each refusal has its own reason and hides internal errors", async () => {
  expect(await verdict(await send({ ...good, name: " " }))).toEqual([
    422,
    "missing_fields",
  ]);
  expect(
    await verdict(await send({ ...good, message: "a".repeat(10001) })),
  ).toEqual([422, "too_long"]);
  expect(await verdict(await send("é".repeat(40000)))).toEqual([
    413,
    "too_long",
  ]);
  expect(await verdict(await send("{"))).toEqual([400, "bad_json"]);
  answer = '{"result":"error","reason":"TypeError: secret"}';
  expect(await verdict(await send(good))).toEqual([502, "upstream_error"]);
  answer = "<html>quota</html>";
  expect(await verdict(await send(good))).toEqual([502, "upstream_error"]);
  answer = '{"result":"error","reason":"rate_limited"}';
  expect(await verdict(await send(good))).toEqual([429, "rate_limited"]);
});

test("a silent Google script ends in a timeout, not an endless wait", async () => {
  const original = AbortSignal.timeout;
  const silent = createServer(() => {});
  await new Promise<void>((done) => silent.listen(0, "127.0.0.1", done));
  const url = process.env.GOOGLE_SCRIPT_URL;
  process.env.GOOGLE_SCRIPT_URL = `http://127.0.0.1:${(silent.address() as { port: number }).port}/`;
  let asked = 0;
  AbortSignal.timeout = (ms) => {
    asked = ms;
    return original.call(AbortSignal, 100);
  };
  try {
    expect(await verdict(await send(good))).toEqual([504, "timeout"]);
    expect(asked).toBe(20000);
    // Vercel coupe la fonction peu après, même si l'envoi du visiteur traîne.
    const { maxDuration } = JSON.parse(readFileSync("vercel.json", "utf8"))
      .functions["api/contact.mjs"];
    expect(maxDuration * 1000).toBeGreaterThan(asked);
    expect(maxDuration).toBeLessThanOrEqual(30);
  } finally {
    AbortSignal.timeout = original;
    process.env.GOOGLE_SCRIPT_URL = url;
    silent.closeAllConnections();
    silent.close();
  }
});

test("one visitor is limited to five messages, all visitors to thirty", async () => {
  const same = { "x-real-ip": "10.9.9.9" };
  for (let i = 0; i < 5; i++) expect((await send(good, same)).status).toBe(200);
  const refused = await send(good, same);
  expect(refused.headers.get("retry-after")).toBe("600");
  expect(await verdict(refused)).toEqual([429, "rate_limited"]);
  let accepted = 0;
  while ((await send(good)).status === 200 && accepted < 40) accepted++;
  expect(accepted).toBeLessThan(30);
});

test("the limit per visitor is shared by all servers, without the address", async () => {
  const fingerprints = async (ip: string) => {
    received = [];
    await send(good, { "x-real-ip": ip });
    return received[0]?.visitor;
  };
  const one = await fingerprints("2001:db8:1:2::1");
  // Un même réseau IPv6 est un seul visiteur, écrit court ou long.
  expect(await fingerprints("2001:0db8:0001:0002:ffff:0:0:9")).toBe(one);
  expect(await fingerprints("2001:db8:1:3::1")).not.toBe(one);
  expect(JSON.stringify(received)).not.toContain("2001");

  // Le script Google compte, d'où que vienne l'appel.
  const script = loadScript();
  const results = (visitor: unknown, times: number) =>
    Array.from({ length: times }, () => script.post({ ...good, visitor })).map(
      (result) => result.reason ?? result.result,
    );
  expect(results(one, 6)).toEqual([
    ...Array(5).fill("success"),
    "rate_limited",
  ]);
  expect(results("b".repeat(32), 1)).toEqual(["success"]);
  // Une empreinte absente ou fausse ne contourne pas la limite.
  expect(results(undefined, 3)).toEqual(Array(3).fill("success"));
  expect(results("n'importe quoi", 3).at(-1)).toBe("rate_limited");
});

test("a visitor's fingerprint needs the key and is gone after ten minutes", async () => {
  const from = { "x-real-ip": "203.0.113.7" };
  await send(good, from);
  // Sans la clé, on ne retrouve pas l'adresse en essayant toutes les adresses.
  const print = received[0].visitor;
  const hash = (key: string) =>
    (key ? createHmac("sha256", key) : createHash("sha256"))
      .update("203.0.113.7")
      .digest("hex")
      .slice(0, 32);
  expect(print).toBe(hash(SECRET));
  expect(print).not.toBe(hash(""));
  expect(print).not.toBe(hash(SECRET.slice(1)));
  // Le serveur ne garde ni n'écrit l'adresse.
  const code = readFileSync("api/contact.mjs", "utf8");
  expect(code.match(/x-real-ip/g)).toHaveLength(1);
  expect(code).not.toMatch(/recent\.push\(\{ ip/);

  // Dix minutes plus tard, tout est oublié : un minuteur l'efface même sans
  // nouvelle visite.
  const timers: number[] = [];
  const timer = globalThis.setTimeout;
  globalThis.setTimeout = ((task: () => void, ms: number) => {
    if (ms >= 60_000) timers.push(ms);
    return timer(task, ms);
  }) as typeof setTimeout;
  try {
    for (let i = 0; i < 4; i++) await send(good, from);
  } finally {
    globalThis.setTimeout = timer;
  }
  expect(timers).toEqual(Array(4).fill(600_000));
  expect((await send(good, from)).status).toBe(429);
  passed += 10 * 60 * 1000;
  expect((await send(good, from)).status).toBe(200);

  // Chez Google : jamais plus de dix minutes, et rien dans la feuille.
  const script = loadScript();
  script.post({ ...good, visitor: print });
  expect(script.kept).toHaveLength(2);
  for (const [, seconds] of script.kept) {
    expect(seconds).toBeGreaterThan(0);
    expect(seconds).toBeLessThanOrEqual(600);
  }
  expect(JSON.stringify([script.rows, script.mails])).not.toContain(print);
});

/* Code.gs dans un faux environnement Google : ce qu'il écrit, pas ce que
   Google en fait. */
function loadScript({ mailFails = false, secret = SECRET } = {}) {
  const rows: unknown[][] = [];
  const mails: { htmlBody: string }[] = [];
  const cache = new Map<string, string>();
  const kept: [string, number][] = [];
  const chain: unknown = new Proxy(() => {}, {
    get: (_, key) => {
      if (key === "getLastRow") return () => rows.length + 1;
      if (key === "appendRow") return (row: unknown[]) => rows.push(row);
      if (key === "setFormula")
        return () => {
          throw new Error("no formula allowed");
        };
      return () => chain;
    },
    apply: () => chain,
  });
  const context = vm.createContext({
    console: { error() {} },
    Date,
    SpreadsheetApp: chain,
    PropertiesService: {
      getScriptProperties: () => ({
        getProperty: (key: string) =>
          key === "CONTACT_SECRET" ? secret : null,
      }),
    },
    LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
    CacheService: {
      getScriptCache: () => ({
        get: (key: string) => cache.get(key) ?? null,
        put: (key: string, value: string, seconds: number) => {
          kept.push([key, seconds]);
          cache.set(key, value);
        },
      }),
    },
    ContentService: {
      MimeType: {},
      createTextOutput: (text: string) => ({ setMimeType: () => text }),
    },
    Session: { getEffectiveUser: () => ({ getEmail: () => "me@site.test" }) },
    Utilities: { formatDate: () => "" },
    MailApp: {
      sendEmail: (mail: { htmlBody: string }) => {
        if (mailFails) throw new Error("quota");
        mails.push(mail);
      },
    },
  });
  vm.runInContext(readFileSync("google-apps-script/Code.gs", "utf8"), context);
  const post = (data: object) =>
    JSON.parse(
      context.doPost({
        postData: { contents: JSON.stringify({ secret: SECRET, ...data }) },
      }),
    );
  return { post, rows, mails, kept };
}

test("Code.gs stores text, survives a mail quota and limits the flow", () => {
  const script = loadScript();
  expect(script.post({ ...good, name: "=1+1", message: "'+261 38" })).toEqual({
    result: "success",
  });
  expect(script.rows[0].slice(1)).toEqual([
    "'=1+1",
    good.email,
    good.subject,
    "'+261 38",
    "Nouveau",
  ]);
  // L'apostrophe de protection n'apparaît pas dans l'email reçu.
  expect(script.mails[0].htmlBody).toContain(">+261 38<");

  const noMail = loadScript({ mailFails: true });
  expect(noMail.post(good).result).toBe("success");
  expect(noMail.rows).toHaveLength(1);

  const answers = Array.from({ length: 31 }, (_, i) =>
    noMail.post({ ...good, visitor: i.toString(16).padStart(32, "0") }),
  );
  expect(answers.at(-1)).toEqual({ result: "error", reason: "rate_limited" });
  expect(noMail.rows).toHaveLength(30);
});

test("the development server stays on this computer", () => {
  const config = readFileSync("vite.config.ts", "utf8");
  expect(config.match(/\bhost:.*$/gm)).toEqual([
    'host: "localhost", port: 8080 },',
  ]);
  const { scripts } = JSON.parse(readFileSync("package.json", "utf8"));
  expect(scripts.dev).not.toContain("--host");
});
