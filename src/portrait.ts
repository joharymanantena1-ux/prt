/* Fichiers écrits par scripts/generate-portrait.mjs. */
const WIDTHS = [480, 800, 1200];
const srcSet = (type: string) =>
  WIDTHS.map((w) => `/images/johary-${w}.${type} ${w}w`).join(", ");
export const PORTRAIT_AVIF = srcSet("avif");
export const PORTRAIT_WEBP = srcSet("webp");
/* Largeur affichée : 5 colonnes et la marge, ou presque tout l'écran. */
export const PORTRAIT_SIZES = "(min-width: 1024px) 42vw, 100vw";
