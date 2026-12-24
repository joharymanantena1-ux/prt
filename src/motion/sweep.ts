import { flushSync } from "react-dom";
import { reducedMotion, settled } from "./media";

/* La signature du site : des blocs citron montent, couvrent l'écran, le
   contenu change dessous, puis ils sortent par le haut. moins de 0,6 s en tout.

   Un balayage commencé n'est jamais annulé et ne bloque aucun clic. Les
   demandes arrivées avant que l'écran soit couvert s'exécutent ensemble ; les
   suivantes, dans un seul balayage de plus. */
const HALF = 280;
const STAGGER = 24;

const move = (
  bands: HTMLElement[],
  half: number,
  from: string,
  to: string,
  easing: string,
) =>
  Promise.all(
    bands.map((band, index) =>
      settled(
        band.animate([{ transform: from }, { transform: to }], {
          duration: half - STAGGER * (bands.length - 1),
          delay: index * STAGGER,
          easing,
          fill: "both",
        }),
        half,
      ),
    ),
  );
/** Les blocs montent jusqu'à tout couvrir, puis sortent par le haut. */
export const cover = (bands: HTMLElement[], half: number) =>
  move(bands, half, "translateY(101%)", "none", "cubic-bezier(.5,0,.75,0)");
export const uncover = (bands: HTMLElement[], half: number) =>
  move(bands, half, "none", "translateY(-101%)", "cubic-bezier(.25,1,.5,1)");

let running = false;
let pending: (() => void)[] = [];

const apply = () => {
  const changes = pending;
  pending = [];
  for (const change of changes) flushSync(change);
};

/* Au-dessus de tout, fenêtres modales comprises (couche supérieure). */
const raise = (layer: HTMLElement) => {
  if (!layer.showPopover) return;
  if (layer.matches(":popover-open")) layer.hidePopover();
  layer.showPopover();
};

export async function sweep(change: () => void) {
  pending.push(change);
  if (running) return;
  if (reducedMotion() || document.hidden || !document.body.animate) {
    apply();
    return;
  }
  running = true;
  const layer = document.createElement("div");
  layer.className = "sweep";
  layer.setAttribute("aria-hidden", "true");
  layer.setAttribute("popover", "manual");
  const count = window.innerWidth < 768 ? 2 : 4;
  const bands = Array.from({ length: count }, () =>
    layer.appendChild(document.createElement("i")),
  );
  document.body.append(layer);
  try {
    raise(layer);
    while (pending.length) {
      await cover(bands, HALF);
      apply();
      raise(layer);
      await uncover(bands, HALF);
    }
  } finally {
    // Quoi qu'il arrive, le contenu demandé est affiché et le bloc s'en va.
    apply();
    layer.remove();
    running = false;
  }
}
