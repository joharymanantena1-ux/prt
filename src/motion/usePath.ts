import { useEffect, type RefObject } from "react";
import { reducedMotion } from "./media";
import { isLight } from "./pace";
import { onFrame, stop } from "./ticker";

/* Le ruban du parcours, vu de haut en bas : une bosse par ligne. Le tracé et le
   point lisent la même formule. */
const LINES = 5;
export const WIDTH = 28;
const across = (at: number) => WIDTH / 2 + 7 * Math.sin(LINES * Math.PI * at);
export const PATH = Array.from({ length: 61 }, (_, i) => {
  const at = i / 60;
  return `${i ? "L" : "M"}${across(at).toFixed(2)} ${(100 * at).toFixed(2)}`;
}).join("");

/* La place du point dans index.css : la première bosse. */
const FIRST = 1 / (2 * LINES);

/* Où est le haut de la liste, en hauteurs d'écran, quand le point part, puis le
   milieu de la liste quand il arrive à la dernière ligne. */
const FROM = 0.74;
const TO = 0.42;

/** Le point citron descend le ruban avec la lecture et s'arrête à chaque ligne.
 *  Sans animation ou sur un appareil lent, il reste sur la première : le poste
 *  actuel. */
export function usePath(root: RefObject<HTMLElement>) {
  useEffect(() => {
    const el = root.current;
    if (!el || reducedMotion()) return;
    const dot = el.querySelector<HTMLElement>(".path-dot")!;
    const rows = [...el.querySelectorAll("li")];
    let stops = [0];
    let height = 0;
    let start = 0;
    let run = 1;
    let goal = 0;
    let now = 0;
    let time = 0;
    let lit = 0;

    const draw = () => {
      const x = across(now) - across(FIRST);
      const y = (now - FIRST) * height;
      dot.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
      let near = 0;
      stops.forEach((at, i) => {
        if (Math.abs(at - now) < Math.abs(stops[near] - now)) near = i;
      });
      if (near === lit) return;
      rows[lit].removeAttribute("data-lit");
      rows[near].setAttribute("data-lit", "");
      lit = near;
    };
    const glide = (at: number) => {
      const gap = time ? Math.min(at - time, 50) : 16;
      time = at;
      now += (goal - now) * (1 - Math.exp(-gap / 90));
      if (Math.abs(goal - now) < 0.001) now = goal;
      draw();
      if (now !== goal) return true;
      time = 0;
      return false;
    };
    const read = () => {
      if (isLight()) return stops[0];
      const part = Math.max(0, Math.min(0.999, (window.scrollY - start) / run));
      return stops[Math.floor(part * stops.length)];
    };
    const follow = () => {
      const next = read();
      if (next === goal) return;
      goal = next;
      if (isLight()) now = goal;
      onFrame(glide);
    };
    /* Mesuré une fois, puis à chaque changement de taille. */
    const measure = () => {
      const box = el.getBoundingClientRect();
      const screen = window.innerHeight;
      height = box.height;
      stops = rows.map((row) => {
        const { top, bottom } = row.getBoundingClientRect();
        return ((top + bottom) / 2 - box.top) / box.height;
      });
      start = box.top + window.scrollY - FROM * screen;
      run = (FROM - TO) * screen + height / 2;
      goal = now = read();
      draw();
    };
    const size = new ResizeObserver(measure);
    size.observe(el);
    // Ce qui est au-dessus décale aussi le parcours.
    size.observe(document.body);
    window.addEventListener("scroll", follow, { passive: true });
    return () => {
      stop(glide);
      size.disconnect();
      window.removeEventListener("scroll", follow);
    };
  }, [root]);
}
