import { useRef, type MouseEvent } from "react";
import { Menu, X } from "lucide-react";
import { useT } from "@/i18n";
import { pathFor, type Lang } from "@/i18n/routes";
import ContactLink from "@/components/ContactLink";
import Logo from "@/components/Logo";
import { useZone } from "@/motion/hooks";
import { isPlainClick } from "@/motion/media";
import { sweep } from "@/motion/sweep";

/* Section lue, et distance depuis son début : la traduction change la hauteur
   des textes, on revient au même endroit de la même section. */
const readingPoint = () => {
  let found: { section: Element; ratio: number } | null = null;
  for (const section of document.querySelectorAll("main > section")) {
    const box = section.getBoundingClientRect();
    if (box.top <= 80) found = { section, ratio: -box.top / box.height };
  }
  return found;
};

function LanguageLink() {
  const { lang, t, openHome } = useT();
  const other: Lang = lang === "fr" ? "en" : "fr";
  return (
    <a
      className="language"
      href={pathFor(other)}
      hrefLang={other}
      lang={other}
      aria-label={t.nav.otherLangName}
      onClick={(event) => {
        if (!isPlainClick(event)) return;
        event.preventDefault();
        void sweep(() => {
          const point = readingPoint();
          openHome(other, window.location.hash);
          // Après le rendu de la nouvelle langue.
          queueMicrotask(() => {
            if (!point) return;
            const box = point.section.getBoundingClientRect();
            window.scrollBy({
              top: box.top + point.ratio * box.height,
              behavior: "instant",
            });
          });
        });
      }}
    >
      {t.nav.otherLang}
    </a>
  );
}

export default function Navigation() {
  const { t } = useT();
  const dialog = useRef<HTMLDialogElement>(null);
  useZone();
  const links = [
    { href: "#projets", label: t.nav.projects },
    { href: "#apropos", label: t.nav.about },
    { href: "#competences", label: t.nav.skills },
  ];
  /* Fermer le menu rend le focus au bouton qui l'a ouvert. Après un choix, il
     doit aller à la section : on le pose une fois le menu fermé. */
  const choose = (event: MouseEvent<HTMLAnchorElement>) => {
    if (!isPlainClick(event)) return;
    event.preventDefault();
    const { hash } = event.currentTarget;
    dialog.current?.close();
    window.history.pushState(null, "", hash);
    const section = document.querySelector<HTMLElement>(hash);
    section?.scrollIntoView({ behavior: "instant" });
    section?.querySelector<HTMLElement>("h2")?.focus({ preventScroll: true });
  };
  return (
    <>
      <a href="#main" className="skip-link">
        {t.nav.skipLink}
      </a>
      <header className="bar">
        <div className="bar-inner">
          <a href="#accueil" className="bar-home" aria-label={t.nav.home}>
            <Logo />
          </a>
          <nav className="bar-links" aria-label={t.nav.main}>
            {links.map((link) => (
              <a key={link.href} href={link.href}>
                {link.label}
              </a>
            ))}
          </nav>
          <div className="bar-tools">
            <LanguageLink />
            <ContactLink className="bar-contact" />
            <button
              type="button"
              className="bar-menu"
              aria-label={t.nav.openMenu}
              aria-haspopup="dialog"
              onClick={() => dialog.current?.showModal()}
            >
              <Menu size={24} aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>
      <dialog ref={dialog} className="menu" aria-label={t.nav.menu}>
        <div className="menu-top">
          <Logo />
          <button
            type="button"
            aria-label={t.nav.closeMenu}
            onClick={() => dialog.current?.close()}
          >
            <X size={26} aria-hidden="true" />
          </button>
        </div>
        <nav aria-label={t.nav.main}>
          {links.map((link) => (
            <a key={link.href} href={link.href} onClick={choose}>
              {link.label}
            </a>
          ))}
        </nav>
        <ContactLink onBefore={() => dialog.current?.close()} />
      </dialog>
    </>
  );
}
