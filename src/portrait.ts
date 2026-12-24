/* Fichiers écrits par scripts/generate-portrait.mjs. */
export const PORTRAIT_WIDTH = 1424;
export const PORTRAIT_HEIGHT = 2168;
const WIDTHS = [480, 800, 1120, PORTRAIT_WIDTH];
const srcSet = (type: string) =>
  WIDTHS.map((w) => `/images/portrait-${w}.${type} ${w}w`).join(", ");
export const PORTRAIT_AVIF = srcSet("avif");
export const PORTRAIT_WEBP = srcSet("webp");
export const PORTRAIT_RELIEF = "/images/portrait-relief.webp";
/* Le hero remplit l'écran : la photo suit sa hauteur (voir .hero-figure). */
export const PORTRAIT_SIZES =
  "(min-width: 1024px) and (min-aspect-ratio: 5/4) 78vh, (min-width: 768px) 58vh, max(320px, 106vh - 390px)";
