import { reducedMotion } from "./media";
import { onFrame, stop } from "./ticker";

/* Lent, sur les 90 dernières images : une sur quatre dépasse 50 ms, ou une sur
   trois change de rythme (plus de 10 ms d'écart avec la précédente). Un rythme
   stable à 30 images par seconde, l'économie d'énergie, n'est pas une lenteur. */
const SPAN = 90;
const LATE = 50;
const OFTEN = SPAN / 4;
const JOLT = 10;
const UNEVEN = SPAN / 3;
/* On mesure pendant que la page défile, et un peu après. */
const REST = 200;

const root = () => document.documentElement;

/** Mode léger : dessins et vagues immobiles, pas de point animé (index.css,
 *  useGallery, useSwell, usePath). */
export const isLight = () => root().hasAttribute("data-light");

/** Passe en mode léger si l'appareil ne suit pas, jusqu'à la fin de la visite
 *  de la page : revenir en arrière ferait clignoter les animations. */
export function watchPace() {
  if (reducedMotion()) return () => undefined;
  const gaps: number[] = [];
  let before = 0;
  let scrolled = 0;

  const sample = (time: number) => {
    if (before) gaps.push(time - before);
    before = time;
    if (gaps.length > SPAN) gaps.shift();
    const late = gaps.filter((gap) => gap > LATE).length;
    const jolts = gaps.filter(
      (gap, i) => i && Math.abs(gap - gaps[i - 1]) > JOLT,
    ).length;
    if (gaps.length === SPAN && (late >= OFTEN || jolts >= UNEVEN)) {
      root().setAttribute("data-light", "");
      off();
      return false;
    }
    if (performance.now() - scrolled < REST) return true;
    before = 0;
    return false;
  };
  const scroll = () => {
    scrolled = performance.now();
    onFrame(sample);
  };
  const off = () => {
    stop(sample);
    window.removeEventListener("scroll", scroll);
  };
  window.addEventListener("scroll", scroll, { passive: true });
  return off;
}
