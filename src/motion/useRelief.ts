import { useEffect, type RefObject } from "react";
import { PORTRAIT_RELIEF } from "@/portrait";
import { finePointer, reducedMotion } from "./media";

/* Ordinateur avec souris, assez rapide, sans économie de données. */
const capable = () => {
  const device = navigator as Navigator & {
    deviceMemory?: number;
    connection?: { saveData?: boolean };
  };
  return (
    finePointer() &&
    !reducedMotion() &&
    window.innerWidth >= 1024 &&
    !device.connection?.saveData &&
    (device.hardwareConcurrency ?? 4) >= 4 &&
    (device.deviceMemory ?? 4) >= 4
  );
};

/** Charge le portrait vivant après l'affichage, au premier mouvement de souris.
 *  L'image reste en place tant qu'il n'est pas prêt, ou s'il échoue. */
export function useRelief(ref: RefObject<HTMLElement>) {
  useEffect(() => {
    const figure = ref.current;
    if (!figure || !capable()) return;
    let gone = false;
    let end: (() => void) | undefined;
    const load = async () => {
      // Hero sorti de l'écran : on attend qu'il revienne.
      if (figure.parentElement!.getBoundingClientRect().bottom < 100) return;
      window.removeEventListener("pointermove", load);
      try {
        const { mountRelief } = await import("./relief");
        const image = figure.querySelector("img")!;
        const unmount = await mountRelief(figure, image, PORTRAIT_RELIEF);
        if (gone) unmount();
        else end = unmount;
      } catch {
        // Pas de WebGL, ou fichier absent : l'image suffit.
      }
    };
    window.addEventListener("pointermove", load, { passive: true });
    return () => {
      gone = true;
      window.removeEventListener("pointermove", load);
      end?.();
    };
  }, [ref]);
}
