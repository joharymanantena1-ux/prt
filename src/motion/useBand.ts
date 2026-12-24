import { useEffect, type RefObject } from "react";
import { finePointer, reducedMotion } from "./media";
import { onFrame, stop } from "./ticker";

const MOST = 1.4;
const motionOf = (row: Element) => row.firstElementChild!.getAnimations()[0];

/** Vitesse des rangées de logos. Le mouvement est en CSS ; ici on ne règle que
 *  son allure, et seulement pendant qu'elle change : le scroll l'accélère un
 *  peu, le survol et la pause l'amènent doucement à l'arrêt. */
export function useBand(ref: RefObject<HTMLElement>, paused: boolean) {
  useEffect(() => {
    const band = ref.current;
    if (!band || reducedMotion() || !band.getAnimations) return;
    const rows = [...band.querySelectorAll<HTMLElement>(".band-row")].map(
      (row) => ({
        row,
        rate: motionOf(row)?.playbackRate ?? 1,
        hover: finePointer() && row.matches(":hover"),
      }),
    );
    let boost = 0;
    let last = 0;
    let visible = false;
    let scrolled = window.scrollY;

    const pace = (time: number) => {
      const gap = last ? Math.min(time - last, 50) : 16;
      last = time;
      boost *= Math.exp(-gap / 450);
      if (boost < 0.01) boost = 0;
      let moving = boost > 0;
      for (const item of rows) {
        const animation = motionOf(item.row);
        if (!animation) continue;
        const goal = paused || item.hover ? 0 : 1 + boost;
        item.rate += (goal - item.rate) * (1 - Math.exp(-gap / 160));
        if (Math.abs(goal - item.rate) < 0.01) item.rate = goal;
        else moving = true;
        animation.playbackRate = item.rate;
      }
      if (!moving || !visible) last = 0;
      return moving && visible;
    };

    const scroll = () => {
      const distance = Math.abs(window.scrollY - scrolled);
      scrolled = window.scrollY;
      if (!visible || paused) return;
      boost = Math.min(MOST, Math.max(boost, distance / 40));
      onFrame(pace);
    };
    const undo: (() => void)[] = [];
    if (finePointer())
      for (const item of rows) {
        const set = (event: PointerEvent) => {
          item.hover = event.type === "pointerenter";
          onFrame(pace);
        };
        item.row.addEventListener("pointerenter", set);
        item.row.addEventListener("pointerleave", set);
        undo.push(() => {
          item.row.removeEventListener("pointerenter", set);
          item.row.removeEventListener("pointerleave", set);
        });
      }
    const sight = new IntersectionObserver((entries) => {
      visible = entries[entries.length - 1].isIntersecting;
      band.toggleAttribute("data-offscreen", !visible);
      if (!visible) return;
      // Les logos encore hors du cadre sont prêts avant d'y entrer.
      for (const image of band.querySelectorAll("img")) image.loading = "eager";
      onFrame(pace);
    });
    sight.observe(band);
    window.addEventListener("scroll", scroll, { passive: true });
    return () => {
      stop(pace);
      sight.disconnect();
      window.removeEventListener("scroll", scroll);
      for (const off of undo) off();
    };
  }, [ref, paused]);
}
