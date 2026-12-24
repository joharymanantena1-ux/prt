/**
 * Écrit le HTML des pages au build (lancé par `npm run build`) :
 *   dist/index.html (anglais), dist/fr.html, dist/404.html
 * et, quand l'adresse publique est connue, dist/sitemap.xml et la ligne
 * Sitemap de robots.txt. L'adresse vient de VITE_SITE_URL, sinon de
 * VERCEL_PROJECT_PRODUCTION_URL, que Vercel fournit au build.
 *
 * Avec une adresse, scripts/check-seo.mjs relit les pages écrites et arrête le
 * build s'il manque une balise de partage ou de référencement.
 *
 * Le script écrit dans index.html n'est accepté par le navigateur que si son
 * empreinte est dans vercel.json. Le build s'arrête si elle n'y est plus.
 */
import { createHash } from "node:crypto";
import { appendFile, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { missingSeo } from "./check-seo.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
// Un autre dossier en argument : les tests y refont un build de production.
const OUT = path.resolve(ROOT, process.argv[2] ?? ".");
const DIST = path.join(OUT, "dist");
const SSR = path.join(OUT, "dist-ssr");

const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
const siteUrl = (
  process.env.VITE_SITE_URL || (vercel ? `https://${vercel}` : "")
).replace(/\/+$/, "");
// En ligne, une page sans adresse publique n'aurait ni image de partage, ni
// canonical, ni sitemap : le build s'arrête et l'ancienne version reste.
if (!siteUrl && (process.env.VERCEL || process.env.CI))
  throw new Error(
    "Adresse publique inconnue : activer les variables système de Vercel, ou définir VITE_SITE_URL",
  );

const { render, head } = await import(
  pathToFileURL(path.join(SSR, "entry-server.js")).href
);
// LinkedIn et Slack gardent l'image par adresse : nouvelle image, nouveau `v`.
const imageVersion = createHash("sha256")
  .update(await readFile(path.join(DIST, "og-image.jpg")))
  .digest("hex")
  .slice(0, 8);

const template = await readFile(path.join(DIST, "index.html"), "utf8");
const fill = (html, mark, value) => {
  if (!html.includes(mark)) throw new Error(`index.html : ${mark} introuvable`);
  return html.replace(mark, () => value);
};
const vercelConfig = await readFile(path.join(ROOT, "vercel.json"), "utf8");
for (const [, attributes, code] of template.matchAll(
  /<script([^>]*)>([\s\S]*?)<\/script>/g,
)) {
  if (/\ssrc=/.test(attributes)) continue;
  const hash = `'sha256-${createHash("sha256").update(code).digest("base64")}'`;
  if (!vercelConfig.includes(hash))
    throw new Error(
      `index.html a changé : dans vercel.json (script-src), mettre ${hash}`,
    );
}
const pages = [
  ["index.html", { page: "home", lang: "en" }],
  ["fr.html", { page: "home", lang: "fr" }],
  ["404.html", { page: "404", lang: "en" }],
];
for (const [file, route] of pages) {
  let html = fill(template, 'lang="en"', `lang="${route.lang}"`);
  html = fill(html, "<!--head-->", head(route, siteUrl, imageVersion));
  html = fill(html, "<!--app-->", render(route));
  await writeFile(path.join(DIST, file), html);
  console.log(`✓ dist/${file} (${Math.round(html.length / 1024)} ko)`);
}

if (siteUrl) {
  const links = [
    ["en", `${siteUrl}/`],
    ["fr", `${siteUrl}/fr`],
    ["x-default", `${siteUrl}/`],
  ]
    .map(
      ([lang, url]) =>
        `<xhtml:link rel="alternate" hreflang="${lang}" href="${url}"/>`,
    )
    .join("");
  const urls = [`${siteUrl}/`, `${siteUrl}/fr`]
    .map((url) => `  <url><loc>${url}</loc>${links}</url>`)
    .join("\n");
  await writeFile(
    path.join(DIST, "sitemap.xml"),
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls}\n</urlset>\n`,
  );
  await appendFile(
    path.join(DIST, "robots.txt"),
    `\nSitemap: ${siteUrl}/sitemap.xml\n`,
  );
  const missing = await missingSeo(DIST, siteUrl);
  if (missing.length)
    throw new Error(`Référencement incomplet :\n- ${missing.join("\n- ")}`);
  console.log(`✓ référencement complet pour ${siteUrl}`);
}
await rm(SSR, { recursive: true, force: true });
