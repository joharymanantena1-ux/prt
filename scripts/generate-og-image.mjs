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
  data("images/johary-1200.webp", "image/webp"),
]);
const logo = await readFile(path.join(ROOT, "src/components/Logo.tsx"), "utf8");
const [J, M] = [...logo.matchAll(/"(M[\d\sLQZ.-]+)"/g)].map(
  (match) => match[1],
);

const html = `<!doctype html><meta charset="utf-8"><style>
@font-face { font-family: Syne; src: url(${syne}) }
@font-face { font-family: Inter; src: url(${inter}); font-weight: 100 900 }
* { box-sizing: border-box; margin: 0 }
body { position: relative; width: 1200px; height: 630px; overflow: hidden;
  background: #0f2a22; color: #eef3e6; font: 500 24px Inter }
.photo { position: absolute; inset: 0 0 0 780px; background: #163a2f }
img { width: 100%; height: 100%; object-fit: cover; object-position: 50% 0 }
.copy { position: absolute; inset: 60px auto 60px 64px; width: 690px;
  display: flex; flex-direction: column }
svg { width: 118px; fill: #d4f24a }
h1 { margin: auto 0 28px -4px; font: 700 108px/.98 Syne; letter-spacing: -.045em }
p { font: 700 32px/1.2 Syne; letter-spacing: -.02em }
em { color: #d4f24a; font-style: normal }
small { margin-top: 16px; color: #a9bdb0; font-size: 24px }
</style><div class="photo"><img src="${photo}"></div>
<div class="copy"><svg viewBox="26 -647 1639 657"><path d="${J}"/><path d="${M}" transform="translate(643 0)"/></svg>
<h1>Johary<br>Manantena</h1><p>Software Engineer · <em>AI Enthusiast</em></p>
<small>Antananarivo, Madagascar</small></div>`;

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
