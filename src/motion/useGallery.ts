import { startTransition, useEffect, useState, type RefObject } from "react";
import { place } from "@/components/projects/ribbon";
import { isLight } from "./pace";
import { onFrame, stop } from "./ticker";

/* Mêmes conditions que dans index.css. */
const MOTION = "(prefers-reduced-motion: no-preference)";
const STAGE = `(min-width: 1024px) and (min-height: 600px) and ${MOTION}`;

/* Le défilement, en hauteurs d'écran : la section monte par-dessus le hero, puis
   chaque projet reste posé au centre et glisse vers le suivant. Total : la
   hauteur de .gallery moins un écran. */
const ENTER = 0.8;
/* La vague part de plus bas que l'écran : les textes ont le temps de partir. */
const DELAY = 0.12;
const HOLD = 0.4;
const SLIDE = 0.65;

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

/* L'inclinaison de chaque carte dans la pile, en degrés. */
const FAN = [-5, 1, 7];

/* Durée du plus long dessin, retards compris (index.css). */
const PLAY = 880;
/* Images laissées au SVG pour être peint, et délai après lequel on renonce à
   l'animer : la carte garde son image. */
const PAINT = 3;
const READY = 300;
/* Une carte est arrivée quand il lui reste moins que ça à parcourir. */
const NEAR = 0.06;

/** Charge et décode les images des dessins quand le navigateur est libre, bien
 *  avant l'arrivée dans la section. Sans elles, les dessins restent en SVG. */
export function useShots(root: RefObject<HTMLElement>, lang: string) {
  const [wanted, setWanted] = useState(false);
  useEffect(() => {
    if (wanted) return;
    const stage = window.matchMedia(STAGE);
    let idle = 0;
    const later: (task: () => void, options?: IdleRequestOptions) => number =
      window.requestIdleCallback ?? ((task) => window.setTimeout(task, 300));
    const ask = () => {
      if (stage.matches && document.readyState === "complete")
        idle = later(() => startTransition(() => setWanted(true)), {
          timeout: 2000,
        });
    };
    ask();
    window.addEventListener("load", ask);
    stage.addEventListener("change", ask);
    return () => {
      window.removeEventListener("load", ask);
      stage.removeEventListener("change", ask);
      window.cancelIdleCallback?.(idle);
    };
  }, [wanted]);
  useEffect(() => {
    const el = root.current;
    if (!wanted || !el) return;
    let current = true;
    const images = [...el.querySelectorAll<HTMLImageElement>(".shot img")];
    Promise.all(images.map((image) => image.decode())).then(
      () => current && el.setAttribute("data-shots", ""),
      () => undefined,
    );
    return () => {
      current = false;
      el.removeAttribute("data-shots");
    };
  }, [root, wanted, lang]);
  return wanted;
}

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
    const done = find<HTMLElement>(".gallery-done");
    const line = done.firstElementChild as SVGElement;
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
        };
      },
    );
    const last = items.length - 1;
    const plane = find<HTMLElement>(".gallery-plane");
    const rise = find<HTMLElement>(".rise");
    const [edge, band] = rise.querySelectorAll("svg");
    const shade = document.querySelector<HTMLElement>(".hero-shade")!;
    const title = document.querySelector<HTMLElement>(".hero h1")!;
    const figure = document.querySelector<HTMLElement>(".hero-figure")!;
    const early = document.querySelectorAll<HTMLElement>(
      ".hero-role, .hero-copy .button",
    );
    const stage = window.matchMedia(STAGE);
    const motion = window.matchMedia(MOTION);
    /* Mesures prises une fois, puis à chaque changement de taille : aucune
       lecture de mise en page pendant le mouvement. */
    let width = 0;
    let screen = 1;
    let top = 0;
    let height = 0;
    let scrolled = 0;
    let crest = 0;
    let goal = 0;
    let now = 0;
    /* L'entrée : 0, le hero ; 1, la galerie en place. */
    let openGoal = 0;
    let open = 0;
    let jumped = false;
    let time = 0;
    let shown = -1;
    let told = false;

    const inView = () =>
      !stage.matches || (top < scrolled + screen && top + height > scrolled);

    /* N'écrit que ce qui change : une carte posée ne coûte rien. */
    const written = new Map<HTMLElement | SVGElement, Record<string, string>>();
    const put = (
      piece: HTMLElement | SVGElement,
      name: "transform" | "opacity" | "visibility",
      value: string,
    ) => {
      const known = written.get(piece) ?? {};
      if (known[name] === value) return;
      known[name] = value;
      written.set(piece, known);
      piece.style[name] = value;
    };
    const mark = (at: number) => {
      // La courbe se remplit : un cadre glisse, son contenu glisse à l'envers.
      const left = (100 * (1 - (at + 1) / items.length)).toFixed(1);
      put(done, "transform", `translateX(-${left}%)`);
      put(line, "transform", `translateX(${left}%)`);
      const index = Math.round(at);
      if (index === shown) return;
      // Une carte passée trop vite pour s'animer ne s'animera plus.
      if (shown >= 0 && inView())
        for (let i = shown; i !== index; i += Math.sign(index - shown))
          items[i].project.dataset.seen = "";
      shown = index;
      items.forEach(({ project }, i) =>
        project.toggleAttribute("data-on", i === index),
      );
      count.textContent = `${index + 1} / ${items.length}`;
      buttons[0].setAttribute("aria-disabled", String(index === 0));
      buttons[1].setAttribute("aria-disabled", String(index === last));
    };
    /* Le métier et le bouton partent avant que la vague ne les touche, puis le
       nom. Quand elle atteint les épaules, le portrait descend un peu avec elle
       et s'efface avant le cou. Elle s'aplatit en arrivant en haut. */
    const enter = () => {
      const part = (from: number, to: number) =>
        clamp((open - from) / (to - from), 0, 1);
      put(shade, "opacity", open ? (0.45 * part(0, 0.34)).toFixed(3) : "");
      const up = (-0.3 * screen * part(0, 0.5)).toFixed(1);
      const leave = (el: HTMLElement, gone: number) => {
        put(el, "transform", open ? `translateY(${up}px)` : "");
        put(el, "opacity", open ? (1 - gone).toFixed(3) : "");
      };
      leave(title, part(0.05, 0.42));
      early.forEach((el) => leave(el, part(0.02, 0.24)));
      const sink = part(0.33, 0.6);
      put(
        figure,
        "transform",
        sink ? `translateY(${(0.09 * screen * sink).toFixed(1)}px)` : "",
      );
      const faded = part(0.33, 0.46);
      put(figure, "opacity", faded ? (1 - faded).toFixed(3) : "");
      const down = ((1 - open) * ((1 + DELAY) * screen + crest)).toFixed(1);
      put(plane, "transform", `translateY(${down}px)`);
      const flat = (1 - 0.8 * ease(part(0.35, 1))).toFixed(3);
      put(edge, "transform", `translateY(-3px) scaleY(${flat})`);
      put(band, "transform", `scaleY(${flat})`);
    };
    const draw = () => {
      enter();
      /* L'éventail : les cartes montent empilées, puis s'ouvrent jusqu'à leur
         place sur la courbe. À 1, c'est exactement la galerie. */
      const fan = ease(clamp((open - 0.4) / 0.6, 0, 1));
      const pack = 1 - fan;
      // Les textes viennent quand les cartes sont presque en place. Leur entrée
      // est une transition (index.css), pas le défilement : la page peut
      // s'arrêter n'importe où, un nom n'est jamais coupé.
      if (told !== open > 0.86) {
        told = !told;
        el.toggleAttribute("data-told", told);
      }
      items.forEach(({ card, dim, back, front }, i) => {
        const at = i * fan - now;
        const far = Math.abs(at);
        // Ce qui ne se voit pas ne coûte rien.
        put(card, "visibility", far > 1.7 ? "hidden" : "");
        if (far <= 1.7) {
          const { x, y, turn, scale } = place(at);
          put(
            card,
            "transform",
            `translate(${(x * width).toFixed(1)}px, ${(y * width).toFixed(1)}px) rotate(${(turn + pack * FAN[i]).toFixed(2)}deg) scale(${(scale * (1 - 0.1 * pack)).toFixed(4)})`,
          );
          put(dim, "visibility", far < 0.01 ? "hidden" : "");
          put(dim, "opacity", (0.82 * Math.min(1, far)).toFixed(2));
          // L'écran traîne un peu, le téléphone devance la carte. Rien ne bouge
          // dans une carte pendant l'éventail : elle ne se redessine pas.
          // Ni pendant qu'un dessin se lance : la place finale est déjà prise.
          const off = i - now;
          const shift =
            Math.sign(off) *
            clamp((Math.abs(off) - NEAR) / (1 - NEAR), 0, 1) *
            width;
          put(
            back,
            "transform",
            `translateX(${(-0.018 * shift).toFixed(1)}px)`,
          );
          put(
            front,
            "transform",
            `translateX(${(0.045 * shift).toFixed(1)}px)`,
          );
        }
      });
      mark(now);
    };

    /* Le dessin s'anime une fois, dès que sa carte arrive au centre, même si la
       page défile encore. L'image complète reste dessous jusqu'à ce que le SVG
       soit peint, et revient dès qu'il a fini. */
    let playing = -1;
    let wait = 0;
    let frames = 0;
    let asked = 0;
    let coming: HTMLElement[] = [];
    const paint = () => {
      if (frames++ < PAINT) return true;
      const ready = performance.now() - asked < READY;
      for (const { dataset } of coming) {
        delete dataset.mount;
        if (ready) dataset.live = "";
      }
      coming = [];
      if (playing < 0) return false;
      if (ready) wait = window.setTimeout(end, PLAY);
      else playing = -1;
      return false;
    };
    const mount = (projects: HTMLElement[]) => {
      for (const { dataset } of projects) {
        dataset.seen = "";
        if (!isLight()) dataset.mount = "";
      }
      if (isLight()) return false;
      coming = projects;
      frames = 0;
      asked = performance.now();
      onFrame(paint);
      return true;
    };
    const end = () => {
      window.clearTimeout(wait);
      stop(paint);
      coming.forEach((project) => project.removeAttribute("data-mount"));
      coming = [];
      items[playing]?.project.removeAttribute("data-live");
      playing = -1;
    };
    const play = () => {
      const index = Math.round(now);
      const arrived = goal === index && Math.abs(now - index) < NEAR;
      // Repartir termine le dessin : jamais de SVG qui s'anime en glissant.
      if (playing >= 0 && !(arrived && playing === index)) end();
      if (!arrived || open < 0.9) return;
      const { project } = items[index];
      if ("seen" in project.dataset) return;
      if (mount([project])) playing = index;
    };
    const read = () => {
      const run = (scrolled - top) / screen;
      openGoal = clamp(run / ENTER, 0, 1);
      goal = toPlace(run - ENTER, last);
    };
    const glide = (at: number) => {
      if (!stage.matches) return false;
      read();
      const gap = time ? Math.min(at - time, 50) : 16;
      time = at;
      const near = inView();
      const pull = 1 - Math.exp(-gap / 80);
      now += (goal - now) * pull;
      open += (openGoal - open) * pull;
      // Un lien du menu mène droit à la galerie en place, sans la traversée.
      const direct = jumped || !near;
      jumped = false;
      if (direct || Math.abs(goal - now) < 0.0004) now = goal;
      if (direct || Math.abs(openGoal - open) < 0.0004) open = openGoal;
      draw();
      if (near) play();
      else end();
      if (now !== goal || open !== openGoal) return true;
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
    /* Au doigt, un dessin attend que la page se pose, mais jamais longtemps. */
    const inSight = new Set<HTMLElement>();
    let latest = 0;
    const settle = () => {
      if (stage.matches || !motion.matches) return;
      window.clearTimeout(wait);
      const unseen = () =>
        [...inSight].filter(({ dataset }) => !("seen" in dataset));
      if (!unseen().length) {
        latest = 0;
        return;
      }
      const time = performance.now();
      latest ||= time + 260;
      wait = window.setTimeout(
        () => {
          latest = 0;
          mount(unseen());
        },
        Math.max(0, Math.min(140, latest - time)),
      );
    };
    const swiped = () => {
      onFrame(follow);
      settle();
    };
    const sight = new IntersectionObserver(
      (entries) => {
        for (const { target, isIntersecting } of entries) {
          const project = target.closest<HTMLElement>(".project")!;
          if (isIntersecting) inSight.add(project);
          else inSight.delete(project);
        }
        settle();
      },
      { threshold: 0.55 },
    );
    items.forEach(({ card }) => sight.observe(card));

    const pageTop = (at: number) => top + (ENTER + toRun(at)) * screen;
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
      read();
      if (openGoal < 0.6 || top + height < scrolled + screen / 2) return;
      event.preventDefault();
      step(by);
    };
    /* Tabuler vers un projet caché l'amène au centre, et vers les boutons
       amène la galerie. */
    const focus = (event: FocusEvent) => {
      if (!stage.matches) return;
      const index = items.findIndex(({ project }) =>
        project.contains(event.target as Node),
      );
      read();
      const pinned = openGoal === 1 && scrolled <= top + height - screen + 1;
      if (pinned && (index < 0 || Math.round(goal) === index)) return;
      go(index < 0 ? Math.round(goal) : index, "instant");
      scrolled = window.scrollY;
      read();
      now = goal;
      open = openGoal;
      draw();
    };

    /* Glisser à la souris déplace la page : une seule source, le défilement. */
    let held: { x: number; at: number; id: number } | null = null;
    let dragged = false;
    const down = (event: PointerEvent) => {
      dragged = false;
      if (!stage.matches || event.button !== 0) return;
      if (!(event.target as Element).closest(".project-card")) return;
      read();
      held = { x: event.clientX, at: goal, id: event.pointerId };
    };
    const drag = (event: PointerEvent) => {
      if (!held || event.pointerId !== held.id) return;
      const moved = event.clientX - held.x;
      if (!dragged && Math.abs(moved) < 6) return;
      if (!dragged) {
        dragged = true;
        list.setPointerCapture(event.pointerId);
        el.dataset.drag = "";
      }
      const at = clamp(held.at - moved / (0.56 * width), 0, last);
      window.scrollTo({ top: pageTop(at), behavior: "instant" });
    };
    const release = (event: PointerEvent) => {
      if (!held || event.pointerId !== held.id) return;
      const from = Math.round(held.at);
      const moved = held.x - event.clientX;
      held = null;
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
      if (!stage.matches) return settle();
      const before = scrolled;
      scrolled = window.scrollY;
      if (
        Math.abs(scrolled - before) > screen / 2 &&
        Math.min(scrolled, before) < top + ENTER * screen
      )
        jumped = true;
      onFrame(glide);
    };
    const measure = () => {
      const box = el.getBoundingClientRect();
      scrolled = window.scrollY;
      width = el.clientWidth;
      screen = window.innerHeight;
      top = box.top + scrolled;
      height = box.height;
      crest = rise.offsetHeight;
      shown = -1;
      if (stage.matches) {
        read();
        now = goal;
        open = openGoal;
        draw();
        onFrame(glide);
        return;
      }
      told = false;
      el.removeAttribute("data-told");
      written.forEach((_, piece) => piece.removeAttribute("style"));
      written.clear();
      follow();
    };
    const size = new ResizeObserver(measure);
    // La page entière : le hero, au-dessus, décale aussi la galerie.
    size.observe(el);
    size.observe(document.body);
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
      end();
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
