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

/** Pose `data-seen` sur le bloc quand il arrive à l'écran, une seule fois. */
export function useSeen(ref: RefObject<HTMLElement>) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!("IntersectionObserver" in window) || reducedMotion()) {
      el.dataset.seen = "";
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        el.dataset.seen = "";
        observer.disconnect();
      },
      { rootMargin: "0px 0px -12% 0px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [ref]);
}

export type Zone = "hero" | "page" | "contact";

/** Où en est la lecture. Posé sur <html> : la barre et le bandeau cookies
 *  changent en CSS, sans nouveau rendu de la page. */
export function useZone() {
  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const hero = document.getElementById("accueil");
      const contact = document.getElementById("contact");
      if (!hero || !contact) return;
      const bar = 72;
      const zone: Zone =
        contact.getBoundingClientRect().top <= bar / 2
          ? "contact"
          : hero.getBoundingClientRect().bottom > bar
            ? "hero"
            : "page";
      const root = document.documentElement;
      if (root.dataset.zone !== zone) root.dataset.zone = zone;
      // Le bandeau cookies se retire dès que le formulaire approche.
      root.toggleAttribute(
        "data-near-contact",
        contact.getBoundingClientRect().top < window.innerHeight,
      );
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      cancelAnimationFrame(frame);
      delete document.documentElement.dataset.zone;
    };
  }, []);
}
