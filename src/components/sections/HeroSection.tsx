import { useT } from "@/i18n";
import ContactLink from "@/components/ContactLink";
import { PORTRAIT_AVIF, PORTRAIT_SIZES, PORTRAIT_WEBP } from "@/portrait";

export default function HeroSection() {
  const { t } = useT();
  return (
    <section id="accueil" className="hero" aria-labelledby="hero-title">
      <div className="hero-grid">
        <div className="hero-copy">
          <h1 id="hero-title">
            <span className="line">
              <span>Johary </span>
            </span>
            <span className="line">
              <span>Manantena</span>
            </span>
          </h1>
          <p className="hero-role">
            <span>{t.hero.role}</span>
            <span className="hero-dot"> · </span>
            <em>{t.hero.accent}</em>
          </p>
          <p className="hero-line">{t.hero.line}</p>
          <div className="hero-foot">
            <ContactLink className="is-solid" />
            <p>{t.hero.place}</p>
          </div>
        </div>
        <div className="hero-photo">
          {/* Peinte dès le HTML : le bloc citron est posé dessus, il ne
              retarde pas son affichage. */}
          <picture>
            <source
              type="image/avif"
              srcSet={PORTRAIT_AVIF}
              sizes={PORTRAIT_SIZES}
            />
            <source
              type="image/webp"
              srcSet={PORTRAIT_WEBP}
              sizes={PORTRAIT_SIZES}
            />
            <img
              src="/images/johary-800.webp"
              alt={t.hero.photoAlt}
              width="800"
              height="1200"
              // React 18 n'écrit cet attribut qu'en minuscules.
              {...{ fetchpriority: "high" }}
            />
          </picture>
          <span className="cover" aria-hidden="true" />
        </div>
      </div>
    </section>
  );
}
