import { useCallback, useRef } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useT } from "@/i18n";
import { RiseWave } from "@/components/Waves";
import { projects, type Project } from "@/data/projects";
import ProjectArt from "@/components/projects/ProjectArt";
import { CURVE } from "@/components/projects/ribbon";
import { isPlainClick } from "@/motion/media";
import { useGallery, useShots } from "@/motion/useGallery";

const THREAD = "M3 15C15 15 17 5 32 5S49 15 64 15 81 5 93 5";

/** Trois cartes posées sur un ruban. Sans animation, les projets se lisent l'un
 *  sous l'autre ; le mouvement est dans motion/useGallery.ts. */
export default function ProjectGallery({
  title,
  onOpen,
}: {
  title: string;
  onOpen: (project: Project) => void;
}) {
  const { t, lang } = useT();
  const root = useRef<HTMLDivElement>(null);
  const shots = useShots(root, lang);
  const latest = useRef(onOpen);
  latest.current = onOpen;
  useGallery(
    root,
    useCallback((index: number) => latest.current(projects[index]), []),
  );
  return (
    <div ref={root} className="gallery">
      <div className="gallery-stage">
        <div className="gallery-plane">
          <RiseWave />
          <svg
            className="gallery-ribbon"
            viewBox="0 0 1000 100"
            aria-hidden="true"
            focusable="false"
          >
            <path d={CURVE} />
          </svg>
          <div className="gallery-head">
            <h2 id="projects-title" tabIndex={-1}>
              {title}
            </h2>
            <div
              className="gallery-tools"
              role="group"
              aria-label={t.projects.browse}
            >
              <button type="button" aria-label={t.projects.previousProject}>
                <ChevronLeft size={22} aria-hidden="true" />
              </button>
              <span className="gallery-mark" aria-hidden="true">
                <span className="gallery-curve">
                  <svg viewBox="0 0 96 20">
                    <path d={THREAD} />
                  </svg>
                  <span className="gallery-done">
                    <svg viewBox="0 0 96 20">
                      <path d={THREAD} />
                    </svg>
                  </span>
                </span>
                <span className="gallery-count">1 / {projects.length}</span>
              </span>
              <button type="button" aria-label={t.projects.nextProject}>
                <ChevronRight size={22} aria-hidden="true" />
              </button>
              <span className="gallery-said sr-only" aria-live="polite" />
            </div>
          </div>
          <ol>
            {projects.map((project, index) => (
              <li
                key={project.key}
                className={`project is-${project.key}`}
                data-on={index ? undefined : ""}
              >
                <div className="project-card">
                  <ProjectArt kind={project.key} lang={lang} shots={shots} />
                  <span className="project-dim" aria-hidden="true" />
                </div>
                <div className="project-text">
                  <h3>
                    <span>{project.name}</span>
                  </h3>
                  <div className="project-rest">
                    <p className="project-note">{t.projects.drawing}</p>
                    <p className="project-line">{project.line[lang]}</p>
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
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </div>
  );
}
