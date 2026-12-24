import { useRef } from "react";
import { useT } from "@/i18n";
import ContactLink from "@/components/ContactLink";
import { RIBBON, RIBBON_BOX } from "@/components/Logo";
import { useRelief } from "@/motion/useRelief";
import {
  PORTRAIT_AVIF,
  PORTRAIT_HEIGHT,
  PORTRAIT_SIZES,
  PORTRAIT_WEBP,
  PORTRAIT_WIDTH,
} from "@/portrait";

/** Une seule scène : fond forêt, ruban JM ton sur ton, portrait détouré, textes. */
export default function HeroSection() {
  const { t } = useT();
  const figure = useRef<HTMLDivElement>(null);
  useRelief(figure);
  return (
    <section id="accueil" className="hero" aria-labelledby="hero-title">
      <div className="hero-stage">
        <svg
          className="hero-jm"
          viewBox={RIBBON_BOX}
          aria-hidden="true"
          focusable="false"
        >
          <path pathLength="1" d={RIBBON} />
          {/* Ouverture : un fil citron trace le ruban, puis s'efface. */}
          <path className="hero-thread" pathLength="1" d={RIBBON} />
        </svg>
        <div className="hero-figure" ref={figure}>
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
              src="/images/portrait-800.webp"
              alt={t.hero.photoAlt}
              width={PORTRAIT_WIDTH}
              height={PORTRAIT_HEIGHT}
              // React 18 n'écrit cet attribut qu'en minuscules.
              {...{ fetchpriority: "high" }}
            />
          </picture>
        </div>
        <span className="hero-shade" aria-hidden="true" />
      </div>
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
        <ContactLink className="is-solid" />
      </div>
      <span className="hero-exit" aria-hidden="true" />
    </section>
  );
}
