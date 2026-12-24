import type { MouseEvent } from "react";
import { useT } from "@/i18n";
import { pathFor, type Lang } from "@/i18n/routes";
import Logo from "@/components/Logo";
import { isPlainClick } from "@/motion/media";
import { sweep } from "@/motion/sweep";

/* Une adresse inconnue n'a pas de langue : les deux sont sur la page. */
const texts: { lang: Lang; title: string; home: string }[] = [
  { lang: "en", title: "This page doesn’t exist.", home: "Back to home" },
  {
    lang: "fr",
    title: "Cette page n’existe pas.",
    home: "Retour à l’accueil",
  },
];

export default function NotFound() {
  const { openHome } = useT();
  const go = (lang: Lang) => (event: MouseEvent) => {
    if (!isPlainClick(event)) return;
    event.preventDefault();
    void sweep(() => {
      openHome(lang);
      window.scrollTo({ top: 0, behavior: "instant" });
    });
  };
  return (
    <main className="lost">
      <Logo />
      <h1>404</h1>
      {texts.map(({ lang, title, home }) => (
        <div key={lang} lang={lang} className="lost-text">
          <p>{title}</p>
          <a href={pathFor(lang)} className="text-link" onClick={go(lang)}>
            {home}
          </a>
        </div>
      ))}
    </main>
  );
}
