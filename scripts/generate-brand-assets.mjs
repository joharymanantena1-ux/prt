/**
 * Icônes du monogramme JM, citron sur forêt :
 *   public/favicon.svg, public/favicon.ico (48×48), public/apple-touch-icon.png
 *
 * Les lettres sont les tracés de Syne 700 (src/components/Logo.tsx), empilés :
 * dans un carré de 16 px, J au-dessus de M reste lisible, JM côte à côte non.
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
const [J, M] = [...logo.matchAll(/"(M[\d\sLQZ.-]+)"/g)].map(
  (match) => match[1],
);
if (!J || !M) throw new Error("Tracés introuvables dans Logo.tsx");

// Unités de la police : M fait 945 de large, chaque lettre 647 de haut.
const GAP = 110;
const icon = (pad) => {
  const size = 647 * 2 + GAP + 2 * pad;
  const left = (size - 945) / 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}"><path fill="#0f2a22" d="M0 0h${size}v${size}H0z"/><g fill="#d4f24a"><path transform="translate(${left + 945 - 606} ${pad + 647})" d="${J}"/><path transform="translate(${left - 77} ${size - pad})" d="${M}"/></g></svg>\n`;
};
const small = icon(110);
await writeFile(path.join(PUBLIC, "favicon.svg"), small);
await writeFile(
  path.join(PUBLIC, "favicon.ico"),
  await sharp(Buffer.from(small)).resize(48, 48).png().toBuffer(),
);
await sharp(Buffer.from(icon(300)))
  .resize(180, 180)
  .png()
  .toFile(path.join(PUBLIC, "apple-touch-icon.png"));
console.log("✓ favicon.svg, favicon.ico, apple-touch-icon.png");
