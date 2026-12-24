import { test, expect } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { cpSync, readFileSync } from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { missingInPage, missingSeo } from "../scripts/check-seo.mjs";

/* Le partage et le référencement ne sont écrits qu'avec l'adresse publique : ces
   tests refont un build de production, à part, sans toucher à dist/. */
const SITE = "https://jm-devs.vercel.app";
const run = (args: string[], env: Record<string, string> = {}) => {
  const clean = { ...process.env };
  for (const name of [
    "CI",
    "VERCEL",
    "VITE_SITE_URL",
    "VERCEL_PROJECT_PRODUCTION_URL",
  ])
    delete clean[name];
  try {
    const out = execFileSync(process.execPath, args, {
      env: { ...clean, ...env },
      encoding: "utf8",
      stdio: "pipe",
    });
    return { ok: true, out };
  } catch (error) {
    return { ok: false, out: String((error as { stderr: string }).stderr) };
  }
};
const VITE = "node_modules/vite/bin/vite.js";

test("a production build has every sharing and search tag, or stops", async () => {
  test.setTimeout(120000);
  const out = test.info().outputPath("site");
  const broken = test.info().outputPath("broken");
  const dist = path.join(out, "dist");
  for (const args of [
    ["build", "--outDir", dist],
    [
      "build",
      "--ssr",
      "src/entry-server.tsx",
      "--outDir",
      path.join(out, "dist-ssr"),
    ],
  ])
    expect(run([VITE, ...args])).toMatchObject({ ok: true });
  cpSync(out, broken, { recursive: true });

  // Comme sur Vercel, qui donne l'adresse sans « https:// ».
  const built = run(["scripts/prerender.mjs", out], {
    VERCEL: "1",
    CI: "1",
    VERCEL_PROJECT_PRODUCTION_URL: "jm-devs.vercel.app",
  });
  expect(built.out).toContain(`référencement complet pour ${SITE}`);
  expect(built.ok).toBe(true);
  expect(await missingSeo(dist, SITE)).toEqual([]);
  const size = await sharp(path.join(dist, "og-image.jpg")).metadata();
  expect([size.width, size.height]).toEqual([1200, 630]);

  // Chaque balise compte : sans elle, la page est refusée.
  for (const [file, url] of [
    ["index.html", `${SITE}/`],
    ["fr.html", `${SITE}/fr`],
  ]) {
    const html = readFileSync(path.join(dist, file), "utf8");
    expect(missingInPage(html, url, SITE)).toEqual([]);
    for (const tag of [
      /<link rel="canonical"[^>]*>/,
      /<link rel="alternate" hreflang="en"[^>]*>/,
      /<link rel="alternate" hreflang="fr"[^>]*>/,
      /<link rel="alternate" hreflang="x-default"[^>]*>/,
      /<meta property="og:url"[^>]*>/,
      /<meta property="og:image"[^>]*>/,
      /<script type="application\/ld\+json">.*?<\/script>/,
      /"jobTitle":"Software Engineer",/,
      /"https:\/\/github\.com\/[^"]*"/,
      /"https:\/\/www\.linkedin\.com\/[^"]*"/,
    ]) {
      expect(html).toMatch(tag);
      expect(
        missingInPage(html.replace(tag, ""), url, SITE),
        `${file} sans ${tag}`,
      ).not.toEqual([]);
    }
    const phone = html.replace('"jobTitle"', '"telephone":"0","jobTitle"');
    expect(missingInPage(phone, url, SITE)).not.toEqual([]);
  }

  // Et un build incomplet s'arrête, sans rien mettre en ligne.
  const stopped = run(["scripts/prerender.mjs", broken], {
    VITE_SITE_URL: "http://jm-devs.vercel.app",
  });
  expect(stopped.ok).toBe(false);
  expect(stopped.out).toContain("Référencement incomplet");
});

test("a build on Vercel stops when the public address is unknown", () => {
  for (const name of ["VERCEL", "CI"]) {
    const { ok, out } = run(["scripts/prerender.mjs", "test-results/nothing"], {
      [name]: "1",
    });
    expect(ok).toBe(false);
    expect(out).toContain("Adresse publique inconnue");
  }
});
