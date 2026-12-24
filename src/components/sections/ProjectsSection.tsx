import { useEffect, useRef, useState } from "react";
import { useT } from "@/i18n";
import { projects, type Project } from "@/data/projects";
import OtherProjects from "@/components/projects/OtherProjects";
import ProjectDialog from "@/components/projects/ProjectDialog";
import ProjectGallery from "@/components/projects/ProjectGallery";
import { sweep } from "@/motion/sweep";

const fromHash = () =>
  projects.find((project) => `#${project.key}` === window.location.hash) ??
  null;

/** Le projet ouvert est dans l'adresse (#levitation) : on peut l'envoyer, et
 *  le bouton retour du navigateur le ferme. */
export default function ProjectsSection() {
  const { t } = useT();
  const [open, setOpen] = useState<Project | null>(null);
  /* Vrai si c'est notre clic qui a ajouté l'adresse à l'historique. */
  const pushed = useRef(false);

  useEffect(() => {
    const sync = () => {
      const project = fromHash();
      if (!project) pushed.current = false;
      setOpen(project);
    };
    sync();
    window.addEventListener("popstate", sync);
    return () => window.removeEventListener("popstate", sync);
  }, []);

  const show = (project: Project) =>
    sweep(() => {
      const hash = `#${project.key}`;
      if (fromHash()) window.history.replaceState(null, "", hash);
      else {
        window.history.pushState(null, "", hash);
        pushed.current = true;
      }
      setOpen(project);
    });

  const closed = () => {
    if (!fromHash()) return;
    if (pushed.current) {
      window.history.back();
      return;
    }
    window.history.replaceState(null, "", "#projets");
    setOpen(null);
    document.getElementById("projets")?.scrollIntoView({ behavior: "instant" });
  };

  return (
    <section id="projets" className="projects" aria-labelledby="projects-title">
      <ProjectGallery onOpen={show} title={t.projects.title} />
      <OtherProjects />
      <ProjectDialog project={open} onShow={show} onClosed={closed} />
    </section>
  );
}
