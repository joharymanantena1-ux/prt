export const reducedMotion = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;
export const finePointer = () =>
  window.matchMedia("(hover: hover) and (pointer: fine)").matches;

/** Fin d'une animation, avec un délai de garde : un onglet caché peut la
 *  suspendre, et le contenu ne doit pas l'attendre. */
export const settled = (animation: Animation, ms: number) =>
  Promise.race([
    animation.finished.catch(() => undefined),
    new Promise((done) => window.setTimeout(done, ms + 120)),
  ]);

/** Un clic simple, sans touche qui ouvre un nouvel onglet. */
export const isPlainClick = (event: {
  button: number;
  metaKey: boolean;
  ctrlKey: boolean;
  shiftKey: boolean;
  altKey: boolean;
}) =>
  event.button === 0 &&
  !event.metaKey &&
  !event.ctrlKey &&
  !event.shiftKey &&
  !event.altKey;
