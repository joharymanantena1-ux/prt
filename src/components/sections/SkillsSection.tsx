import { memo, useEffect, useRef, useState, type CSSProperties } from "react";
import { Pause, Play } from "lucide-react";
import { useT } from "@/i18n";
import { technologies, type Technology } from "@/data/technologies";
import { useBand } from "@/motion/useBand";

/* La liste, puis trois copies : de quoi remplir les écrans très larges. */
const TURNS = [0, 1, 2, 3];

const Tech = ({
  tech,
  copy,
  phone,
}: {
  tech: Technology;
  copy: boolean;
  phone: boolean;
}) => (
  <li
    className={phone ? "tech is-phone" : "tech"}
    aria-hidden={copy || undefined}
  >
    <span
      className="tech-case"
      style={{ "--w": tech.width, "--h": tech.height } as CSSProperties}
    >
      {/* Le nom est écrit dessous : le logo n'a rien à ajouter. */}
      <img
        src={tech.logo}
        alt=""
        width={tech.width}
        height={tech.height}
        loading="lazy"
        decoding="async"
        draggable="false"
      />
    </span>
    <span className="tech-name">{tech.name}</span>
  </li>
);

/** Sur téléphone, la première rangée porte aussi les logos de la seconde, qui
 *  n'est alors pas affichée : chaque logo n'est lu qu'une fois. */
const Rows = memo(() => {
  const [first, second] = technologies;
  return (
    <>
      <div className="band-row">
        <ul>
          {TURNS.map((turn) => [
            ...first.map((tech) => (
              <Tech
                key={turn + tech.name}
                tech={tech}
                copy={turn > 0}
                phone={false}
              />
            )),
            ...(turn < 2 ? second : []).map((tech) => (
              <Tech key={turn + tech.name} tech={tech} copy={turn > 0} phone />
            )),
          ])}
        </ul>
      </div>
      <div className="band-row">
        <ul>
          {TURNS.map((turn) =>
            second.map((tech) => (
              <Tech
                key={turn + tech.name}
                tech={tech}
                copy={turn > 0}
                phone={false}
              />
            )),
          )}
        </ul>
      </div>
    </>
  );
});
Rows.displayName = "Rows";

/** Pause au survol d'une rangée, avec le bouton, et tant que le bouton a le
 *  focus du clavier. Après un choix au bouton, c'est ce choix qui compte. */
export default function SkillsSection() {
  const { t } = useT();
  const band = useRef<HTMLDivElement>(null);
  const [paused, setPaused] = useState(false);
  const [held, setHeld] = useState(false);
  useBand(band, paused || held);
  // Le même bouton arrête aussi les vagues : tout ce qui bouge tout seul.
  useEffect(() => {
    document.documentElement.toggleAttribute("data-still", paused);
  }, [paused]);
  return (
    <section id="competences" className="skills" aria-labelledby="skills-title">
      <div className="skills-head">
        <h2 id="skills-title" tabIndex={-1}>
          {t.skills.title}
        </h2>
        <button
          type="button"
          className="band-toggle"
          aria-label={paused ? t.skills.play : t.skills.pause}
          onFocus={(event) =>
            setHeld(event.currentTarget.matches(":focus-visible"))
          }
          onBlur={() => setHeld(false)}
          onClick={() => {
            setPaused(!paused);
            setHeld(false);
          }}
        >
          {paused ? (
            <Play size={20} aria-hidden="true" />
          ) : (
            <Pause size={20} aria-hidden="true" />
          )}
        </button>
      </div>
      <div
        ref={band}
        className="band"
        role="group"
        aria-label={t.skills.label}
        data-paused={paused || held || undefined}
      >
        <Rows />
      </div>
    </section>
  );
}
