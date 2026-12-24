/**
 * Prépare le portrait du hero. La photo détourée est recadrée et convertie,
 * jamais retouchée ni agrandie.
 *   assets/portrait/newDev-image.png (fond transparent)
 * → public/images/portrait-{480,800,1120,1424}.{avif,webp}
 *   assets/portrait/newDev-depth.png (scripts/generate-depth.mjs)
 * → public/images/portrait-relief.webp : même cadrage. Rouge et vert : la pente
 *   de la surface, pour la lumière. Bleu : la profondeur, 128 pour le visage.
 *
 * Usage : node scripts/generate-portrait.mjs
 * Les fichiers produits sont dans Git. Si la photo change : régler `FRAME` et
 * `HEAD` (en pixels de la photo) et les largeurs de src/portrait.ts.
 */
import { mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT = path.join(ROOT, "public", "images");
const PHOTO = path.join(ROOT, "assets", "portrait", "newDev-image.png");
const DEPTH = path.join(ROOT, "assets", "portrait", "newDev-depth.png");
/* La personne, avec 3 % d'air de chaque côté pour le mouvement du relief. */
const FRAME = { left: 242, top: 10, width: 1424, height: 2168 };
/* La tête, cou compris : le relief l'y aplatit, le visage reste fixe. */
const HEAD = { x: 1014, y: 410, rx: 330, ry: 430 };
const HEAD_RELIEF = 0.12;
const WIDTHS = [480, 800, 1120, FRAME.width];
const RELIEF_WIDTH = 480;

const kb = (info) => `${Math.round(info.size / 1024)} ko`;
await mkdir(OUT, { recursive: true });
if (!(await sharp(PHOTO).metadata()).hasAlpha)
  throw new Error("Le portrait doit être détouré (PNG à fond transparent).");

const master = await sharp(PHOTO).extract(FRAME).png().toBuffer();
const write = async (width) => {
  const image = sharp(master).resize(width);
  const file = path.join(OUT, `portrait-${width}`);
  const [avif, webp] = await Promise.all([
    image.clone().avif({ quality: 58, effort: 6 }).toFile(`${file}.avif`),
    image.clone().webp({ quality: 80, effort: 6 }).toFile(`${file}.webp`),
  ]);
  console.log(
    `✓ portrait-${width} (${avif.height} px) : avif ${kb(avif)}, webp ${kb(webp)}`,
  );
};
await Promise.all(WIDTHS.map(write));

/* ── Relief ────────────────────────────────────────────────────────────────── */
const W = RELIEF_WIDTH;
const H = Math.round((W * FRAME.height) / FRAME.width);
const plane = async (input, channel) =>
  Float32Array.from(
    await sharp(input)
      .extract(FRAME)
      .resize(W, H, { fit: "fill" })
      .extractChannel(channel)
      .raw()
      .toBuffer(),
    (v) => v / 255,
  );
const blur = (source, radius) => {
  let from = source;
  for (const [step, length, other] of [
    [1, W, H],
    [W, H, W],
    [1, W, H],
    [W, H, W],
  ]) {
    const to = new Float32Array(from.length);
    const jump = step === 1 ? W : 1;
    for (let line = 0; line < other; line++)
      for (let i = 0; i < length; i++) {
        let sum = 0;
        for (let k = -radius; k <= radius; k++)
          sum +=
            from[line * jump + Math.min(length - 1, Math.max(0, i + k)) * step];
        to[line * jump + i * step] = sum / (2 * radius + 1);
      }
    from = to;
  }
  return from;
};
const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

const alpha = await plane(PHOTO, 3);
const raw = await plane(DEPTH, 0);
/* Hors de la silhouette, la profondeur du bord est prolongée : le contour suit
   le corps au lieu de s'étirer vers le fond. */
const solid = alpha.map((a) => (a > 0.98 ? 1 : 0));
let depth = raw.map((d, i) => d * solid[i]);
let weight = solid;
for (const radius of [2, 5, 12, 30, 60]) {
  const sum = blur(depth, radius);
  const total = blur(weight, radius);
  depth = depth.map((d, i) =>
    weight[i] > 0 ? d : total[i] > 1e-4 ? sum[i] / total[i] : 0,
  );
  weight = weight.map((w, i) => (w > 0 || total[i] > 1e-4 ? 1 : 0));
}
depth = blur(depth, 2);

const scale = W / FRAME.width;
const head = (x, y) => {
  const dx = (x / scale + FRAME.left - HEAD.x) / HEAD.rx;
  const dy = (y / scale + FRAME.top - HEAD.y) / HEAD.ry;
  return 1 - smooth(0.85, 1.35, Math.hypot(dx, dy));
};
let face = 0;
let count = 0;
for (let i = 0; i < depth.length; i++)
  if (solid[i] && head(i % W, Math.floor(i / W)) === 1) {
    face += depth[i];
    count++;
  }
face /= count;
const offset = blur(
  depth.map(
    (d, i) =>
      (d - face) * (1 - (1 - HEAD_RELIEF) * head(i % W, Math.floor(i / W))),
  ),
  3,
);
const most = offset.reduce((max, d) => Math.max(max, Math.abs(d)), 0);

/* Pente de la surface : forme large seulement, aucun détail inventé. */
const shape = blur(depth, 5);
const pixels = Buffer.alloc(W * H * 3);
const byte = (v) => Math.round(127.5 + 127.5 * Math.max(-1, Math.min(1, v)));
for (let y = 0; y < H; y++)
  for (let x = 0; x < W; x++) {
    const i = y * W + x;
    const at = (px, py) =>
      shape[
        Math.min(H - 1, Math.max(0, py)) * W + Math.min(W - 1, Math.max(0, px))
      ];
    const nx = (at(x - 2, y) - at(x + 2, y)) * 45;
    const ny = (at(x, y - 2) - at(x, y + 2)) * 45;
    const length = Math.hypot(nx, ny, 1);
    pixels[i * 3] = byte(nx / length);
    pixels[i * 3 + 1] = byte(ny / length);
    pixels[i * 3 + 2] = byte(offset[i] / most);
  }
const relief = await sharp(pixels, {
  raw: { width: W, height: H, channels: 3 },
})
  .webp({ quality: 95, smartSubsample: true, effort: 6 })
  .toFile(path.join(OUT, "portrait-relief.webp"));
console.log(`✓ portrait-relief (${W}×${H}) : ${kb(relief)}`);
