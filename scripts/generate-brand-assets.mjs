/**
 * Icônes du ruban JM, citron sur forêt :
 *   public/favicon.svg, public/favicon.ico (48×48), public/apple-touch-icon.png
 *
 * Même tracé que src/components/Logo.tsx, étiré en hauteur et plus épais pour
 * remplir un carré : à 16 px, le J et le M se lisent encore.
 *
 * Usage : node scripts/generate-brand-assets.mjs
 */
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PUBLIC = path.join(ROOT, "public");
const logo = await readFile(path.join(ROOT, "src/components/Logo.tsx"), "utf8");
const ribbon = logo.match(/RIBBON =\s*"([^"]+)"/)?.[1];
if (!ribbon) throw new Error("Tracé introuvable dans Logo.tsx");

const SIZE = 128;
const TALL = 1.2;
const icon = (thick, pad) => {
  // Le trait va de 10 à 106 en largeur et de 12 à 80 en hauteur.
  const scale = (SIZE - 2 * pad - thick) / 96;
  const middle = { x: 58, y: 46 };
  const path = ribbon.replace(/([MCV])([\d. ]+)/g, (_, letter, numbers) => {
    const at = numbers.trim().split(" ").map(Number);
    const x = (v) => +(SIZE / 2 + (v - middle.x) * scale).toFixed(1);
    const y = (v) => +(SIZE / 2 + (v - middle.y) * scale * TALL).toFixed(1);
    if (letter === "V") return `V${y(at[0])}`;
    return letter + at.map((v, i) => (i % 2 ? y(v) : x(v))).join(" ");
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${SIZE} ${SIZE}"><path fill="#0f2a22" d="M0 0h${SIZE}v${SIZE}H0z"/><path fill="none" stroke="#d4f24a" stroke-width="${thick}" stroke-linecap="round" stroke-linejoin="round" d="${path}"/></svg>\n`;
};
const small = icon(17, 8);
await writeFile(path.join(PUBLIC, "favicon.svg"), small);
await writeFile(
  path.join(PUBLIC, "favicon.ico"),
  await sharp(Buffer.from(small)).resize(48, 48).png().toBuffer(),
);
await sharp(Buffer.from(icon(12, 24)))
  .resize(180, 180)
  .png()
  .toFile(path.join(PUBLIC, "apple-touch-icon.png"));
console.log("✓ favicon.svg, favicon.ico, apple-touch-icon.png");
