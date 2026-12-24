import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { Dict } from "./fr";
import { dicts, pathFor, routeOf, type Lang, type Route } from "./routes";

interface Ctx extends Route {
  t: Dict;
  /** Ouvre l'accueil dans une langue sans recharger la page. */
  openHome: (lang: Lang, hash?: string) => void;
}
const LanguageContext = createContext<Ctx | null>(null);

export function LanguageProvider({
  initial,
  children,
}: {
  initial: Route;
  children: ReactNode;
}) {
  const [route, setRoute] = useState(initial);
  const { page, lang } = route;

  useEffect(() => {
    if (page !== "home") return;
    // Réécrire la même langue ferait recalculer les styles de toute la page.
    if (document.documentElement.lang !== lang)
      document.documentElement.lang = lang;
    document.title = dicts[lang].meta.title;
    document
      .querySelector('meta[name="description"]')
      ?.setAttribute("content", dicts[lang].meta.description);
  }, [page, lang]);

  useEffect(() => {
    const sync = () => {
      const next = routeOf(window.location.pathname);
      setRoute((now) =>
        now.page === next.page && now.lang === next.lang ? now : next,
      );
    };
    window.addEventListener("popstate", sync);
    return () => window.removeEventListener("popstate", sync);
  }, []);

  const openHome = useCallback((next: Lang, hash = "") => {
    window.history.pushState(null, "", pathFor(next) + hash);
    setRoute({ page: "home", lang: next });
  }, []);

  const value = useMemo(
    () => ({ page, lang, t: dicts[lang], openHome }),
    [page, lang, openHome],
  );
  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useT(): Ctx {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error("useT must be used within LanguageProvider");
  return ctx;
}
