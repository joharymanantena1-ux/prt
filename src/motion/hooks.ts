import { useEffect, type RefObject } from "react";
import { finePointer, reducedMotion } from "./media";

/** Bouton contact magnétique : 8 px au plus, souris seulement. */
export function useMagnetic(ref: RefObject<HTMLElement>) {
  useEffect(() => {
    const el = ref.current;
    if (!el || !finePointer() || reducedMotion()) return;
    let box: DOMRect | null = null;
    const enter = () => {
      el.style.translate = "";
      box = el.getBoundingClientRect();
    };
    const pull = (event: PointerEvent) => {
      if (!box) return;
      const x = (event.clientX - box.left) / box.width - 0.5;
      const y = (event.clientY - box.top) / box.height - 0.5;
      el.style.translate = `${(x * 16).toFixed(1)}px ${(y * 12).toFixed(1)}px`;
    };
    const release = () => {
      box = null;
      el.style.translate = "";
    };
    el.addEventListener("pointerenter", enter);
    el.addEventListener("pointermove", pull);
    el.addEventListener("pointerleave", release);
    return () => {
      el.removeEventListener("pointerenter", enter);
      el.removeEventListener("pointermove", pull);
      el.removeEventListener("pointerleave", release);
    };
  }, [ref]);
}

export type Zone = "hero" | "page" | "contact";

/** Où en est la lecture. Posé sur <html> : la barre et le bandeau cookies
 *  changent en CSS, sans nouveau rendu de la page. */
export function useZone() {
  useEffect(() => {
    const hero = document.querySelector(".hero-end");
    const contact = document.getElementById("contact");
    if (!hero || !contact || !("IntersectionObserver" in window)) return;
    const root = document.documentElement;
    const at = { hero: true, contact: false };
    /* Le navigateur prévient au passage d'une limite : rien à lire à chaque
       image du défilement. */
    const watch = (
      el: Element,
      rootMargin: string,
      tell: (entry: IntersectionObserverEntry) => void,
    ) => {
      const observer = new IntersectionObserver(
        (entries) => tell(entries[entries.length - 1]),
        { rootMargin },
      );
      observer.observe(el);
      return observer;
    };
    const update = () => {
      const zone: Zone = at.contact ? "contact" : at.hero ? "hero" : "page";
      if (root.dataset.zone !== zone) root.dataset.zone = zone;
    };
    const observers = [
      watch(hero, "-72px 0px 0px 0px", (entry) => {
        at.hero = entry.isIntersecting;
        update();
      }),
      // Le haut de la section est passé sous le milieu de la barre.
      watch(contact, "0px 0px -96% 0px", (entry) => {
        at.contact = entry.isIntersecting || entry.boundingClientRect.top < 0;
        update();
      }),
      // Le bandeau cookies se retire dès que le formulaire approche.
      watch(contact, "0px", (entry) =>
        root.toggleAttribute(
          "data-near-contact",
          entry.isIntersecting || entry.boundingClientRect.top < 0,
        ),
      ),
    ];
    return () => {
      observers.forEach((observer) => observer.disconnect());
      delete root.dataset.zone;
    };
  }, []);
}
