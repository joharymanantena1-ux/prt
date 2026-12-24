import { Component, useEffect, useLayoutEffect, type ReactNode } from "react";
import { LanguageProvider, useT } from "@/i18n";
import { dicts, type Route } from "@/i18n/routes";
import { watchPace } from "@/motion/pace";
import CookieConsent from "@/components/CookieConsent";
import Footer from "@/components/Footer";
import Navigation from "@/components/Navigation";
import NotFound from "@/components/NotFound";
import AboutSection from "@/components/sections/AboutSection";
import ContactSection from "@/components/sections/ContactSection";
import HeroSection from "@/components/sections/HeroSection";
import ProjectsSection from "@/components/sections/ProjectsSection";
import SkillsSection from "@/components/sections/SkillsSection";

/** Une erreur d'affichage montre un message et un bouton, pas un écran vide. */
class CrashGuard extends Component<{ children: ReactNode }> {
  state = { crashed: false };
  static getDerivedStateFromError() {
    return { crashed: true };
  }
  render() {
    if (!this.state.crashed) return this.props.children;
    const t = dicts[document.documentElement.lang === "fr" ? "fr" : "en"];
    return (
      <main className="lost">
        <h1>{t.crash.title}</h1>
        <button
          type="button"
          className="button is-solid"
          onClick={() => window.location.reload()}
        >
          <span>{t.crash.reload}</span>
        </button>
      </main>
    );
  }
}

function Page() {
  const { page } = useT();
  if (page === "404") return <NotFound />;
  return (
    <>
      <Navigation />
      <main id="main" tabIndex={-1}>
        <HeroSection />
        <ProjectsSection />
        <AboutSection />
        <SkillsSection />
        <ContactSection />
      </main>
      <Footer />
      <CookieConsent />
    </>
  );
}

/* Avant les effets de toutes les sections ; au build, il n'y a pas de page. */
const useFirst = import.meta.env.SSR ? useEffect : useLayoutEffect;

export default function App({ route }: { route: Route }) {
  // Le script d'index.html attend ce signal pour garder les animations. Après
  // 4 s il a renoncé : la page reprend sa mise en page avant toute mesure.
  useFirst(() => {
    window.dispatchEvent(new Event("app-ready"));
    document.documentElement.classList.add("js");
  }, []);
  useEffect(watchPace, []);
  return (
    <CrashGuard>
      <LanguageProvider initial={route}>
        <Page />
      </LanguageProvider>
    </CrashGuard>
  );
}
