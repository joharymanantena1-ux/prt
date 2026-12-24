import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { useT } from "@/i18n";
import { OPEN_COOKIES } from "@/cookies";
import { storage } from "@/storage";

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
    dataLayer?: unknown[];
  }
}
const STORAGE_KEY = "cookie-consent";

// Load analytics only after opt-in; no third-party request on the first paint.
function enableAnalytics() {
  if (document.getElementById("portfolio-analytics")) return;
  window.dataLayer = window.dataLayer || [];
  // gtag’s queue expects an Arguments object, matching Google’s bootstrap.
  window.gtag = function () {
    // eslint-disable-next-line prefer-rest-params
    window.dataLayer?.push(arguments);
  };
  window.gtag("consent", "default", {
    ad_storage: "denied",
    analytics_storage: "granted",
    ad_user_data: "denied",
    ad_personalization: "denied",
  });
  window.gtag("js", new Date());
  window.gtag("config", "G-09ET3KDENS", { anonymize_ip: true });
  const script = document.createElement("script");
  script.id = "portfolio-analytics";
  script.async = true;
  script.src = "https://www.googletagmanager.com/gtag/js?id=G-09ET3KDENS";
  document.head.appendChild(script);
}

/* La barre a une place libre à partir de cette largeur. */
const ROOM = "(min-width: 768px)";
const watchRoom = (tell: () => void) => {
  const media = window.matchMedia(ROOM);
  media.addEventListener("change", tell);
  return () => media.removeEventListener("change", tell);
};

/** Le choix ne se pose jamais sur la page. Il prend une place vide : dans la
 *  barre ou, sur téléphone, au-dessus de « À propos ». Rouvert par le visiteur,
 *  il s'affiche dans le pied de page, à côté du bouton. */
export default function CookieConsent() {
  const { t } = useT();
  const room = useSyncExternalStore(
    watchRoom,
    () => window.matchMedia(ROOM).matches,
    () => true,
  );
  const [state, setState] = useState<"closed" | "first" | "asked">("closed");
  const first = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const saved = storage.get(STORAGE_KEY);
    if (saved === "granted") enableAnalytics();
    else if (saved !== "denied") setState("first");
    const open = () => setState("asked");
    window.addEventListener(OPEN_COOKIES, open);
    return () => window.removeEventListener(OPEN_COOKIES, open);
  }, []);
  useEffect(() => {
    if (state === "asked") first.current?.focus();
  }, [state]);
  if (state === "closed") return null;
  const decide = (accept: boolean) => {
    const wasGranted = storage.get(STORAGE_KEY) === "granted";
    storage.set(STORAGE_KEY, accept ? "granted" : "denied");
    setState("closed");
    if (state === "asked")
      document.querySelector<HTMLElement>(".footer button")?.focus();
    if (accept) enableAnalytics();
    // Retirer son accord arrête la mesure tout de suite.
    else if (wasGranted)
      window.gtag?.("consent", "update", { analytics_storage: "denied" });
  };
  const place = state === "asked" ? ".footer" : room ? ".bar" : ".about";
  return createPortal(
    <aside className="cookies" aria-label={t.cookies.label}>
      <p>{t.cookies.text}</p>
      <button ref={first} type="button" onClick={() => decide(false)}>
        {t.cookies.refuse}
      </button>
      <button type="button" onClick={() => decide(true)}>
        {t.cookies.accept}
      </button>
    </aside>,
    document.querySelector(`${place} .cookies-place`)!,
  );
}
