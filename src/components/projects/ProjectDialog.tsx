import { useEffect, useRef } from "react";
import { X } from "lucide-react";
import { useT } from "@/i18n";
import { projects, type Project } from "@/data/projects";
import ProjectArt from "@/components/projects/ProjectArt";

/** Le détail d'un projet, dans un <dialog> natif plein écran : Échap le ferme,
 *  Tab reste dedans, et le focus revient au lien qui l'a ouvert. */
export default function ProjectDialog({
  project,
  onShow,
  onClosed,
}: {
  project: Project | null;
  onShow: (project: Project) => void;
  onClosed: () => void;
}) {
  const { t, lang } = useT();
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (!project) {
      if (dialog.open) dialog.close();
      return;
    }
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
  }, [project]);

  const index = project ? projects.indexOf(project) : 0;
  const at = (offset: number) =>
    projects[(index + offset + projects.length) % projects.length];
  return (
    <dialog
      ref={ref}
      className="detail"
      aria-labelledby="detail-title"
      onClose={onClosed}
    >
      <div className="detail-bar">
        <div role="group" aria-label={t.projects.browse}>
          <button type="button" onClick={() => onShow(at(-1))}>
            {t.projects.previous}
          </button>
          <button type="button" onClick={() => onShow(at(1))}>
            {t.projects.next}
          </button>
        </div>
        <button type="button" onClick={() => ref.current?.close()}>
          {t.projects.close}
          <X size={22} aria-hidden="true" />
        </button>
      </div>
      <h2 id="detail-title" aria-live="polite">
        {project?.name}
      </h2>
      {project && (
        <div className="detail-body">
          <div className="detail-lead">
            <p>{project.line[lang]}</p>
            <p className="detail-context">{project.context[lang]}</p>
          </div>
          <figure>
            <div className={`project-art is-${project.key}`}>
              <ProjectArt kind={project.key} lang={lang} />
            </div>
            <figcaption>{t.projects.illustration}</figcaption>
          </figure>
          <div className="detail-story">
            <h3>{t.projects.challenge}</h3>
            <p>{project.problem[lang]}</p>
            <h3>{t.projects.contribution}</h3>
            <p>{project.contribution[lang]}</p>
            <h3>{t.projects.outcome}</h3>
            <p>{project.outcome[lang]}</p>
            <h3>{t.projects.stack}</h3>
            <p>{project.technologies.join(", ")}</p>
            {project.url && (
              <a
                className="text-link is-strong"
                href={project.url}
                target="_blank"
                rel="noopener noreferrer"
              >
                {t.projects.visit}
                <span className="sr-only">
                  {" "}
                  {project.name} ({t.projects.newTab})
                </span>
              </a>
            )}
          </div>
        </div>
      )}
    </dialog>
  );
}
