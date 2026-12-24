import { useEffect, type RefObject } from "react";
import { place } from "@/components/projects/ribbon";
import { onFrame, stop } from "./ticker";

/* Mêmes conditions que dans index.css. */
const MOTION = "(prefers-reduced-motion: no-preference)";
const STAGE = `(min-width: 1024px) and (min-height: 600px) and ${MOTION}`;

/* Le défilement, en hauteurs d'écran : chaque projet reste posé au centre, puis
   glisse vers le suivant. Total : la hauteur de .gallery moins un écran. */
const HOLD = 0.55;
const SLIDE = 0.85;

const clamp = (value: number, low: number, high: number) =>
  Math.max(low, Math.min(high, value));
const ease = (t: number) => t * t * (3 - 2 * t);
const unease = (t: number) => 0.5 - Math.sin(Math.asin(1 - 2 * t) / 3);

/** Hauteurs d'écran défilées -> place sur la courbe (0, 1, 2), et l'inverse. */
const toPlace = (run: number, last: number) => {
  const index = clamp(Math.floor(run / (HOLD + SLIDE)), 0, last);
  const inside = run - index * (HOLD + SLIDE) - HOLD;
  return index === last ? last : index + ease(clamp(inside / SLIDE, 0, 1));
};
const toRun = (at: number) => {
  const index = Math.floor(at);
  const rest = at - index;
  return (
    index * (HOLD + SLIDE) + (rest ? HOLD + SLIDE * unease(rest) : HOLD / 2)
  );
};

/**
 * La galerie des projets. Sur grand écran, le défilement de la page fait
 * glisser les cartes le long du ruban ; ailleurs, la liste défile au doigt.
 * Une seule valeur, `now`, place tout : cartes, plans, noms et indicateur.
 * Aucun rendu React pendant le mouvement.
 */
export function useGallery(
  root: RefObject<HTMLElement>,
  onOpen: (index: number) => void,
) {
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const find = <T extends Element>(name: string) =>
      el.querySelector<T>(name)!;
    const list = find<HTMLElement>("ol");
    const count = find(".gallery-count");
    const curve = find<SVGPathElement>(".gallery-curve .is-done");
    const said = find(".gallery-said");
    const buttons = [
      ...el.querySelectorAll<HTMLButtonElement>(".gallery-tools button"),
    ];
    const items = [...el.querySelectorAll<HTMLElement>(".project")].map(
      (project) => {
        const part = (name: string) =>
          project.querySelector<HTMLElement>(name)!;
        return {
          project,
          card: part(".project-card"),
          dim: part(".project-dim"),
          back: part(".plane.is-back"),
          front: part(".plane.is-front"),
          name: part("h3 span"),
          rest: part(".project-rest"),
        };
      },
    );
    const last = items.length - 1;
    const stage = window.matchMedia(STAGE);
    const motion = window.matchMedia(MOTION);
    let width = 0;
    let goal = 0;
    let now = 0;
    let time = 0;
    let shown = -1;

    const mark = (at: number) => {
      curve.style.strokeDashoffset = (1 - (at + 1) / items.length).toFixed(2);
      const index = Math.round(at);
      if (index === shown) return;
      shown = index;
      items.forEach(({ project }, i) =>
        project.toggleAttribute("data-on", i === index),
      );
      count.textContent = `${index + 1} / ${items.length}`;
      buttons[0].setAttribute("aria-disabled", String(index === 0));
      buttons[1].setAttribute("aria-disabled", String(index === last));
    };
    const draw = () => {
      items.forEach(({ card, dim, back, front, name, rest }, i) => {
        const at = i - now;
        const far = Math.abs(at);
        // Trop loin pour être vue : elle ne coûte plus rien.
        card.style.visibility = far > 1.7 ? "hidden" : "";
        if (far <= 1.7) {
          const { x, y, turn, scale } = place(at);
          card.style.transform = `translate(${(x * width).toFixed(1)}px, ${(y * width).toFixed(1)}px) rotate(${turn.toFixed(2)}deg) scale(${scale.toFixed(4)})`;
          dim.style.opacity = (0.6 * Math.min(1, far)).toFixed(2);
          // L'écran traîne un peu, le téléphone devance la carte.
          const shift = clamp(at, -1, 1) * width;
          back.style.transform = `translateX(${(-0.018 * shift).toFixed(1)}px)`;
          front.style.transform = `translateX(${(0.045 * shift).toFixed(1)}px)`;
        }
        // Un nom est tout à fait sorti avant que l'autre n'entre.
        name.style.transform = `translateY(${(clamp(at / 0.46, -1, 1) * 135).toFixed(1)}%)`;
        rest.style.opacity = clamp(1 - far / 0.3, 0, 1).toFixed(2);
      });
      mark(now);
    };
    /* Le dessin de la carte s'anime une fois, quand elle arrive au centre. */
    const arrive = (top: number) => {
      if (top > window.innerHeight * 0.45) return;
      const item = items[Math.round(now)];
      if (Math.abs(now - Math.round(now)) < 0.12)
        item.project.dataset.seen = "";
    };

    const read = () => {
      const box = el.getBoundingClientRect();
      goal = toPlace(-box.top / window.innerHeight, last);
      return box;
    };
    const glide = (at: number) => {
      if (!stage.matches) return false;
      const box = read();
      const gap = time ? Math.min(at - time, 50) : 16;
      time = at;
      const inView = box.top < window.innerHeight && box.bottom > 0;
      now += (goal - now) * (1 - Math.exp(-gap / 80));
      if (!inView || Math.abs(goal - now) < 0.0004) now = goal;
      draw();
      if (inView) arrive(box.top);
      if (now !== goal) return true;
      time = 0;
      return false;
    };

    /* Au doigt : la liste défile elle-même, on suit seulement sa position. */
    const swipeAt = () => {
      const run = list.scrollWidth - list.clientWidth;
      return run > 0 ? (list.scrollLeft / run) * last : 0;
    };
    const follow = () => {
      if (!stage.matches && motion.matches) mark(swipeAt());
    };
    const swiped = () => onFrame(follow);
    const sight = new IntersectionObserver(
      (entries) => {
        for (const entry of entries)
          if (entry.isIntersecting && !stage.matches)
            (entry.target.closest(".project") as HTMLElement).dataset.seen = "";
      },
      { threshold: 0.55 },
    );
    items.forEach(({ card }) => sight.observe(card));

    const pageTop = (at: number) =>
      el.getBoundingClientRect().top +
      window.scrollY +
      toRun(at) * window.innerHeight;
    const go = (index: number, behavior: ScrollBehavior = "smooth") => {
      if (index < 0 || index > last) return;
      if (stage.matches) window.scrollTo({ top: pageTop(index), behavior });
      else
        list.scrollTo({
          left: ((list.scrollWidth - list.clientWidth) * index) / last,
          behavior,
        });
    };
    const step = (by: number) => {
      const from = stage.matches ? (read(), goal) : swipeAt();
      const index = clamp(Math.round(from) + by, 0, last);
      go(index);
      said.textContent = items[index].name.textContent;
    };
    const press = buttons.map((button, i) => {
      const click = () => step(i ? 1 : -1);
      button.addEventListener("click", click);
      return () => button.removeEventListener("click", click);
    });
    const key = (event: KeyboardEvent) => {
      const by = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
      if (!by || !stage.matches || event.defaultPrevented) return;
      if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey)
        return;
      if (document.querySelector("dialog[open]")) return;
      const box = el.getBoundingClientRect();
      const half = window.innerHeight / 2;
      if (box.top > half || box.bottom < half) return;
      event.preventDefault();
      step(by);
    };
    /* Tabuler vers un projet caché l'amène au centre. */
    const focus = (event: FocusEvent) => {
      if (!stage.matches) return;
      const index = items.findIndex(({ project }) =>
        project.contains(event.target as Node),
      );
      const box = read();
      const pinned = box.top <= 1 && box.bottom >= window.innerHeight - 1;
      if (index < 0 || (pinned && Math.round(goal) === index)) return;
      go(index, "instant");
      read();
      now = goal;
      draw();
    };

    /* Glisser à la souris déplace la page : une seule source, le défilement. */
    let hold: { x: number; at: number; id: number } | null = null;
    let dragged = false;
    const down = (event: PointerEvent) => {
      dragged = false;
      if (!stage.matches || event.button !== 0) return;
      if (!(event.target as Element).closest(".project-card")) return;
      read();
      hold = { x: event.clientX, at: goal, id: event.pointerId };
    };
    const drag = (event: PointerEvent) => {
      if (!hold || event.pointerId !== hold.id) return;
      const moved = event.clientX - hold.x;
      if (!dragged && Math.abs(moved) < 6) return;
      if (!dragged) {
        dragged = true;
        list.setPointerCapture(event.pointerId);
        el.dataset.drag = "";
      }
      const at = clamp(hold.at - moved / (0.56 * width), 0, last);
      window.scrollTo({ top: pageTop(at), behavior: "instant" });
    };
    const release = (event: PointerEvent) => {
      if (!hold || event.pointerId !== hold.id) return;
      const from = Math.round(hold.at);
      const moved = hold.x - event.clientX;
      hold = null;
      delete el.dataset.drag;
      if (!dragged) return;
      // Un geste court suffit pour passer au suivant.
      read();
      const by = Math.abs(moved) > width * 0.08 ? Math.sign(moved) : 0;
      go(
        clamp(
          by > 0
            ? Math.max(from + 1, Math.round(goal))
            : by < 0
              ? Math.min(from - 1, Math.round(goal))
              : from,
          0,
          last,
        ),
      );
    };
    const click = (event: MouseEvent) => {
      const index = items.findIndex(({ card }) =>
        card.contains(event.target as Node),
      );
      if (index < 0 || dragged || !motion.matches) return;
      const at = Math.round(stage.matches ? goal : swipeAt());
      if (index === at) onOpen(index);
      else go(index);
    };

    const schedule = () => {
      if (stage.matches) onFrame(glide);
    };
    const measure = () => {
      width = el.clientWidth;
      shown = -1;
      if (stage.matches) {
        read();
        now = goal;
        draw();
        onFrame(glide);
        return;
      }
      for (const { card, dim, back, front, name, rest } of items)
        for (const piece of [card, dim, back, front, name, rest])
          piece.removeAttribute("style");
      follow();
    };
    const size = new ResizeObserver(measure);
    size.observe(el);
    stage.addEventListener("change", measure);
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("keydown", key);
    list.addEventListener("scroll", swiped, { passive: true });
    list.addEventListener("pointerdown", down);
    list.addEventListener("pointermove", drag);
    list.addEventListener("pointerup", release);
    list.addEventListener("pointercancel", release);
    list.addEventListener("click", click);
    el.addEventListener("focusin", focus);
    return () => {
      stop(glide);
      stop(follow);
      size.disconnect();
      sight.disconnect();
      press.forEach((off) => off());
      stage.removeEventListener("change", measure);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("keydown", key);
      list.removeEventListener("scroll", swiped);
      list.removeEventListener("pointerdown", down);
      list.removeEventListener("pointermove", drag);
      list.removeEventListener("pointerup", release);
      list.removeEventListener("pointercancel", release);
      list.removeEventListener("click", click);
      el.removeEventListener("focusin", focus);
    };
  }, [root, onOpen]);
}
