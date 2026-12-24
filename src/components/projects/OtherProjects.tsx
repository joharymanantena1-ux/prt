import { useEffect, useRef, useState, type CSSProperties } from "react";
import { ArrowUpRight } from "lucide-react";
import { useT } from "@/i18n";
import { otherProjects } from "@/data/projects";
import { finePointer, reducedMotion } from "@/motion/media";

const VISIBLE = 5;

/** Aperçu qui suit le curseur avec un léger retard. Une seule plaque bouge, et
 *  sa boucle s'arrête quand elle a rejoint la souris. */
function useCursorPreview(
  list: React.RefObject<HTMLElement>,
  plate: React.RefObject<HTMLElement>,
) {
  useEffect(() => {
    const el = list.current;
    const preview = plate.current;
    if (!el || !preview || !finePointer()) return;
    const ease = reducedMotion() ? 1 : 0.18;
    const goal = { x: 0, y: 0 };
    const at = { x: 0, y: 0 };
    let on = false;
    let frame = 0;
    const tick = () => {
      frame = 0;
      at.x += (goal.x - at.x) * ease;
      at.y += (goal.y - at.y) * ease;
      preview.style.transform = `translate3d(${at.x}px, ${at.y}px, 0)`;
      if (Math.abs(goal.x - at.x) + Math.abs(goal.y - at.y) > 0.4)
        frame = requestAnimationFrame(tick);
    };
    const move = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      const row = (event.target as Element).closest<HTMLElement>("[data-row]");
      if (!row) return hide();
      goal.x = Math.min(event.clientX + 28, window.innerWidth - 300);
      goal.y = Math.min(event.clientY - 80, window.innerHeight - 180);
      if (!on) Object.assign(at, goal);
      on = true;
      const { row: name } = row.dataset;
      for (const child of preview.children as Iterable<HTMLElement>)
        child.hidden = child.dataset.name !== name;
      preview.dataset.on = "";
      if (!frame) frame = requestAnimationFrame(tick);
    };
    const hide = () => {
      on = false;
      delete preview.dataset.on;
    };
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerleave", hide);
    window.addEventListener("scroll", hide, { passive: true });
    return () => {
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerleave", hide);
      window.removeEventListener("scroll", hide);
      cancelAnimationFrame(frame);
    };
  }, [list, plate]);
}

export default function OtherProjects() {
  const { t, lang } = useT();
  const [all, setAll] = useState(false);
  const list = useRef<HTMLUListElement>(null);
  const plate = useRef<HTMLDivElement>(null);
  useCursorPreview(list, plate);
  return (
    <div className="others">
      <div className="grid">
        <h3>{t.projects.others}</h3>
        <div className="others-body">
          <ul ref={list} id="other-projects">
            {otherProjects.map((project, index) => {
              const content = (
                <>
                  <span className="other-name">{project.name}</span>
                  <span className="other-line">{project.line[lang]}</span>
                  <span className="other-kind">{project.category[lang]}</span>
                </>
              );
              return (
                <li
                  key={project.name}
                  data-row={project.name}
                  hidden={!all && index >= VISIBLE}
                >
                  {project.url ? (
                    <a
                      href={project.url}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {content}
                      <ArrowUpRight size={20} aria-hidden="true" />
                      <span className="sr-only">({t.projects.newTab})</span>
                    </a>
                  ) : (
                    <div>{content}</div>
                  )}
                </li>
              );
            })}
          </ul>
          <button
            type="button"
            className="text-link is-strong needs-js"
            aria-expanded={all}
            aria-controls="other-projects"
            onClick={() => setAll(!all)}
          >
            {all ? t.projects.showLess : t.projects.showAll}
          </button>
        </div>
      </div>
      <div ref={plate} className="preview" aria-hidden="true">
        {otherProjects.map((project) => (
          <div key={project.name} data-name={project.name} hidden>
            {project.mark ? (
              <i
                style={{ "--mark": `url(${project.mark})` } as CSSProperties}
              />
            ) : (
              <b>{project.name}</b>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
