import { useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";
import { useT } from "@/i18n";
import { technologies } from "@/data/projects";

const Names = ({ copy = false }: { copy?: boolean }) => (
  <ul aria-hidden={copy || undefined}>
    {technologies.map((name) => (
      <li key={name}>{name}</li>
    ))}
  </ul>
);

/** Bandeau lent en CSS. La liste est doublée pour boucler sans saut. Pause au
 *  survol, au focus, avec le bouton, et hors de l'écran. */
export default function SkillsSection() {
  const { t } = useT();
  const band = useRef<HTMLDivElement>(null);
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    const el = band.current;
    if (!el || !("IntersectionObserver" in window)) return;
    const observer = new IntersectionObserver((entries) => {
      el.toggleAttribute(
        "data-offscreen",
        !entries[entries.length - 1].isIntersecting,
      );
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return (
    <section id="competences" className="skills" aria-labelledby="skills-title">
      <h2 id="skills-title" tabIndex={-1}>
        {t.skills.title}
      </h2>
      <div
        ref={band}
        className="band"
        role="group"
        aria-label={t.skills.label}
        data-paused={paused || undefined}
      >
        <div className="band-track">
          <Names />
          <Names copy />
        </div>
        <button
          type="button"
          className="band-toggle"
          aria-label={paused ? t.skills.play : t.skills.pause}
          onClick={() => setPaused(!paused)}
        >
          {paused ? (
            <Play size={20} aria-hidden="true" />
          ) : (
            <Pause size={20} aria-hidden="true" />
          )}
        </button>
      </div>
    </section>
  );
}
