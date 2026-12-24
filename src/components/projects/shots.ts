import type { Lang } from "@/i18n/routes";
import type { Project } from "@/data/projects";

/* Images du fond des dessins (scripts/generate-project-shots.mjs), une par plan.
   La carte les montre toujours, et les détails qui s'animent sont dessinés
   par-dessus : le navigateur n'a presque que des calques à déplacer. */
export const PLANES = ["back", "front"] as const;

/** Partie utile de chaque plan dans le dessin de 640×400 : rien de vide à
 *  afficher. Les mêmes valeurs placent `.shot` dans index.css. */
export const CROP = {
  back: { x: 40, y: 32, width: 476, height: 368 },
  front: { x: 368, y: 8, width: 248, height: 392 },
};

export const shotPath = (
  key: Project["key"],
  lang: Lang,
  plane: (typeof PLANES)[number],
) => `/images/projects/${key}-${lang}-${plane}`;
