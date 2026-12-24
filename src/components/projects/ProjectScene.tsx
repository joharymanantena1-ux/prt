import { useEffect, useRef, type RefObject } from "react";
import { useT } from "@/i18n";
import { projects, type Project } from "@/data/projects";
import ProjectArt from "@/components/projects/ProjectArt";
import { useSeen } from "@/motion/hooks";
import { isPlainClick } from "@/motion/media";
import { cover, uncover } from "@/motion/sweep";

/* Mêmes conditions que la scène épinglée d'index.css. */
const PINNED =
  "(min-width: 1024px) and (min-height: 600px) and (prefers-reduced-motion: no-preference)";
const HALF = 200;

/**
 * Le défilement choisit le projet affiché dans la scène épinglée. Tout est en
 * attributs posés sur les éléments, sans rendu React : les trois projets sont
 * toujours dans la page, et sans la scène ils se lisent l'un sous l'autre.
 */
function usePinnedScene(track: RefObject<HTMLDivElement>) {
  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const steps = [...el.querySelectorAll<HTMLElement>(".project")];
    const bands = [...el.querySelectorAll<HTMLElement>(".scene-sweep i")];
    const count = el.querySelector(".scene-count");
    const media = window.matchMedia(PINNED);
    let shown = 0;
    let target = 0;
    let busy = false;
    let frame = 0;

    const show = (index: number) => {
      shown = index;
      steps.forEach((step, i) => step.toggleAttribute("data-on", i === index));
      if (count) count.textContent = `${index + 1} / ${steps.length}`;
    };
    /* Tronçon du défilement où l'on se trouve, un par projet. */
    const reading = () => {
      const box = el.getBoundingClientRect();
      const run = box.height - window.innerHeight;
      const step = Math.floor((-box.top / run) * steps.length);
      return Math.max(0, Math.min(steps.length - 1, step));
    };
    const inView = () => {
      const box = el.getBoundingClientRect();
      return box.top < window.innerHeight && box.bottom > 0;
    };
    /* Le dernier projet demandé gagne : un défilement rapide ne joue pas un
       balayage par projet traversé. */
    const play = async () => {
      if (busy) return;
      busy = true;
      while (shown !== target) {
        if (inView() && !document.hidden) {
          await cover(bands, HALF);
          show(target);
          await uncover(bands, HALF);
        } else show(target);
      }
      busy = false;
    };
    const update = () => {
      frame = 0;
      if (!media.matches) return;
      target = reading();
      if (shown !== target) void play();
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    /* Tabuler vers un projet caché défile jusqu'à lui. */
    const focus = (event: FocusEvent) => {
      if (!media.matches) return;
      const index = steps.findIndex((step) =>
        step.contains(event.target as Node),
      );
      const box = el.getBoundingClientRect();
      const run = box.height - window.innerHeight;
      const pinned = box.top <= 1 && -box.top <= run + 1;
      if (index < 0 || (pinned && index === reading())) return;
      target = index;
      show(index);
      window.scrollTo({
        top: box.top + window.scrollY + (run * (index + 0.5)) / steps.length,
        behavior: "instant",
      });
    };
    if (media.matches) show(reading());
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    el.addEventListener("focusin", focus);
    return () => {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      el.removeEventListener("focusin", focus);
      cancelAnimationFrame(frame);
    };
  }, [track]);
}

function Step({
  project,
  first,
  onOpen,
}: {
  project: Project;
  first: boolean;
  onOpen: (project: Project) => void;
}) {
  const { t, lang } = useT();
  const art = useRef<HTMLDivElement>(null);
  useSeen(art);
  return (
    <li className="project" data-on={first ? "" : undefined}>
      <h3>{project.name}</h3>
      <div className="project-text">
        <p>{project.line[lang]}</p>
        <p className="project-tech">
          {project.technologies.slice(0, 3).join(" · ")}
        </p>
        <a
          href={`#${project.key}`}
          className="text-link is-strong"
          onClick={(event) => {
            if (!isPlainClick(event)) return;
            event.preventDefault();
            onOpen(project);
          }}
        >
          {t.projects.view}
          <span className="sr-only"> {project.name}</span>
        </a>
      </div>
      <div ref={art} className="project-art">
        <ProjectArt kind={project.key} lang={lang} />
        <span className="cover" aria-hidden="true" />
      </div>
    </li>
  );
}

export default function ProjectScene({
  title,
  onOpen,
}: {
  title: string;
  onOpen: (project: Project) => void;
}) {
  const track = useRef<HTMLDivElement>(null);
  usePinnedScene(track);
  return (
    <div ref={track} className="track">
      <div className="scene">
        <div className="scene-head">
          <h2 id="projects-title" tabIndex={-1}>
            {title}
          </h2>
          <span className="scene-count" aria-hidden="true">
            1 / {projects.length}
          </span>
        </div>
        <ol>
          {projects.map((project, index) => (
            <Step
              key={project.key}
              project={project}
              first={index === 0}
              onOpen={onOpen}
            />
          ))}
        </ol>
        <div className="scene-sweep" aria-hidden="true">
          <i />
          <i />
          <i />
        </div>
      </div>
    </div>
  );
}
