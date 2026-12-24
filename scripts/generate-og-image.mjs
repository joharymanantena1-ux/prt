/**
 * Image de partage public/og-image.jpg (1200×630) : nom, rôle, monogramme et
 * photo, comme le hero. Rendue par le navigateur avec les polices du site, en
 * double taille puis réduite.
 *
 * Usage : node scripts/generate-og-image.mjs, à relancer si le hero ou la photo
 * change.
 */
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";
import sharp from "sharp";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PUBLIC = path.join(ROOT, "public");
const data = async (file, type) =>
  `data:${type};base64,${(await readFile(path.join(PUBLIC, file))).toString("base64")}`;
const [syne, inter, photo] = await Promise.all([
  data("fonts/syne-700-v24.woff2", "font/woff2"),
  data("fonts/inter-var-v21.woff2", "font/woff2"),
  data("images/portrait-1424.webp", "image/webp"),
]);
const logo = await readFile(path.join(ROOT, "src/components/Logo.tsx"), "utf8");
const ribbon = logo.match(/RIBBON =\s*"([^"]+)"/)[1];
const mark = (name) =>
  `<svg class="${name}" viewBox="3 5 110 82"><path d="${ribbon}"/></svg>`;

const html = `<!doctype html><meta charset="utf-8"><style>
@font-face { font-family: Syne; src: url(${syne}) }
@font-face { font-family: Inter; src: url(${inter}); font-weight: 100 900 }
* { box-sizing: border-box; margin: 0 }
body { position: relative; width: 1200px; height: 630px; overflow: hidden;
  background: #0f2a22; color: #eef3e6; font: 500 24px Inter }
.back { position: absolute; top: 36px; right: 64px; height: 560px; stroke: #163a2f }
img { position: absolute; top: 22px; left: 560px; height: 760px }
.copy { position: absolute; inset: 56px auto 56px 64px; width: 690px;
  display: flex; flex-direction: column }
svg { fill: none; stroke-width: 12; stroke-linecap: round; stroke-linejoin: round }
.mark { width: 104px; stroke: #d4f24a }
h1 { margin: auto 0 30px -4px; font: 700 108px/.98 Syne; letter-spacing: -.045em }
/* Encore lisible dans un aperçu de 300 px de large. */
p { font: 700 54px/1.12 Syne; letter-spacing: -.035em }
em { color: #d4f24a; font-style: normal }
</style>
${mark("back")}
<img src="${photo}">
<div class="copy">${mark("mark")}
<h1>Johary<br>Manantena</h1><p>Software Engineer<br><em>AI Enthusiast</em></p></div>`;

const browser = await chromium.launch({ channel: "chrome" });
const page = await browser.newPage({
  viewport: { width: 1200, height: 630 },
  deviceScaleFactor: 2,
});
await page.setContent(html);
await page.evaluate(() => document.fonts.ready);
const shot = await page.screenshot();
await browser.close();
const { size } = await sharp(shot)
  .resize(1200, 630)
  .jpeg({ quality: 86, mozjpeg: true })
  .toFile(path.join(PUBLIC, "og-image.jpg"));
console.log(`✓ og-image.jpg (${Math.round(size / 1024)} ko)`);
