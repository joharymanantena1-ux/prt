import { reducedMotion } from "./media";
import { onFrame, stop } from "./ticker";

/* Lent : une image sur quatre dépasse 25 ms, sur les 90 dernières. L'appareil
   chargé un instant ne suffit pas, et le site normal en reste très loin. */
const LATE = 25;
const SPAN = 90;
const OFTEN = 0.25;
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
  const late: boolean[] = [];
  let before = 0;
  let scrolled = 0;

  const sample = (time: number) => {
    if (before) late.push(time - before > LATE);
    before = time;
    if (late.length > SPAN) late.shift();
    if (late.length === SPAN && late.filter(Boolean).length >= SPAN * OFTEN) {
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
