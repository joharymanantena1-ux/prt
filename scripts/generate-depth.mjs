/**
 * Carte de profondeur du portrait, calculée sur cette machine : la photo n'est
 * envoyée nulle part, seul le modèle (Depth Anything V2 small) est téléchargé.
 *   assets/portrait/newDev-image.png → assets/portrait/newDev-depth.png
 *
 * Usage, seulement quand la photo change (l'outil est lourd, il n'est pas dans
 * les dépendances du projet) :
 *   npm install --no-save @huggingface/transformers
 *   node scripts/generate-depth.mjs && node scripts/generate-portrait.mjs
 */
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { env, pipeline, RawImage } from "@huggingface/transformers";
import sharp from "sharp";

const DIR = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../assets/portrait",
);
const SIZE = { width: 1022, height: 1022 };
const flat = path.join(os.tmpdir(), "portrait-flat.png");

env.cacheDir = path.join(os.tmpdir(), "depth-model");
await sharp(path.join(DIR, "newDev-image.png"))
  .flatten({ background: "#808080" })
  .toFile(flat);
const estimate = await pipeline(
  "depth-estimation",
  "onnx-community/depth-anything-v2-small",
  { dtype: "fp32" },
);
estimate.processor.image_processor.size = SIZE;
const { depth } = await estimate(await RawImage.read(flat));
await depth.save(path.join(DIR, "newDev-depth.png"));
console.log(`✓ newDev-depth.png (${depth.width}×${depth.height})`);
