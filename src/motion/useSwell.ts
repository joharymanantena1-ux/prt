import { useEffect, type RefObject } from "react";
import { reducedMotion } from "./media";
import { isLight } from "./pace";
import { onFrame, stop } from "./ticker";

/* Prête une demi-hauteur d'écran avant d'être vue. */
const NEAR = { rootMargin: "50% 0px" };

/** Houle des séparations. Le mouvement est en CSS ; ici, le scroll la gonfle un
 *  peu (30 % au plus), puis elle se calme. Arrêtée hors de l'écran. */
export function useSwell(ref: RefObject<HTMLElement>) {
  useEffect(() => {
    const waves = ref.current;
    if (!waves || reducedMotion() || !("IntersectionObserver" in window))
      return;
    const swell = waves.firstElementChild as HTMLElement;
    let goal = 0;
    let now = 0;
    let last = 0;
    let visible = false;
    let scrolled = window.scrollY;

    const breathe = (time: number) => {
      const gap = last ? Math.min(time - last, 50) : 16;
      last = time;
      goal *= Math.exp(-gap / 380);
      now += (goal - now) * (1 - Math.exp(-gap / 220));
      const moving = visible && (goal > 0.002 || now > 0.002);
      if (!moving) goal = now = last = 0;
      swell.style.scale = moving ? `1 ${(1 + now).toFixed(4)}` : "";
      return moving;
    };
    const scroll = () => {
      const distance = Math.abs(window.scrollY - scrolled);
      scrolled = window.scrollY;
      if (!visible || isLight()) return;
      goal = Math.max(goal, Math.min(0.3, distance / 200));
      onFrame(breathe);
    };
    const sight = new IntersectionObserver((entries) => {
      visible = entries[entries.length - 1].isIntersecting;
      waves.toggleAttribute("data-offscreen", !visible);
    }, NEAR);
    sight.observe(waves);
    window.addEventListener("scroll", scroll, { passive: true });
    return () => {
      stop(breathe);
      sight.disconnect();
      window.removeEventListener("scroll", scroll);
    };
  }, [ref]);
}
