import type { Lang } from "@/i18n/routes";
import type { Project } from "@/data/projects";

/* Images des dessins terminés (scripts/generate-project-shots.mjs), une par
   plan. La carte les montre toujours, sauf pendant que son dessin s'anime : le
   navigateur n'a plus que des calques à déplacer. */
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
