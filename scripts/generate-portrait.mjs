/**
 * Prépare la photo du hero : recadrage 2:3 et conversion, sans autre retouche.
 *   public/images/johary-new.jpg quand elle existe, sinon la photo provisoire
 *   assets/portrait/newDev-image.png (détourée, hors de /public)
 * →  public/images/johary-{480,800,1200}.{avif,webp}
 *
 * Usage : node scripts/generate-portrait.mjs
 * Les fichiers produits sont dans Git : à relancer quand la photo change. Le
 * cadrage part du haut et du centre ; pour une photo où le visage est ailleurs,
 * régler `POSITION`.
 */
import { existsSync } from "node:fs";
import { mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT = path.join(ROOT, "public", "images");
const FINAL = path.join(OUT, "johary-new.jpg");
const TEMPORARY = path.join(ROOT, "assets", "portrait", "newDev-image.png");
const POSITION = "top";
const WIDTHS = [480, 800, 1200];

await mkdir(OUT, { recursive: true });
let source;
if (existsSync(FINAL)) {
  source = sharp(FINAL).rotate();
} else {
  console.log("Photo provisoire : public/images/johary-new.jpg est absente.");
  // Marges transparentes retirées, puis un peu d'air au-dessus des cheveux.
  const { data, info } = await sharp(TEMPORARY)
    .trim()
    .toBuffer({ resolveWithObject: true });
  const width = Math.round(info.width * 1.06);
  const side = Math.round((width - info.width) / 2);
  source = sharp(data).extend({
    top: 170,
    left: side,
    right: side,
    background: { r: 0, g: 0, b: 0, alpha: 0 },
  });
}
const master = await source.toBuffer();
for (const width of WIDTHS) {
  const image = sharp(master).resize(width, width * 1.5, {
    fit: "cover",
    position: POSITION,
  });
  const file = path.join(OUT, `johary-${width}`);
  const avif = await image
    .clone()
    .avif({ quality: 58, effort: 6 })
    .toFile(`${file}.avif`);
  const webp = await image
    .clone()
    .webp({ quality: 78, effort: 6 })
    .toFile(`${file}.webp`);
  console.log(
    `✓ johary-${width} : avif ${Math.round(avif.size / 1024)} ko, webp ${Math.round(webp.size / 1024)} ko`,
  );
}
