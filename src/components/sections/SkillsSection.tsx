import Reveal from "@/components/motion/Reveal";
import { useT } from "@/i18n";
import Lines from "@/components/motion/Lines";
import TechMarquee from "@/components/TechMarquee";

export default function SkillsSection() {
  const { lang } = useT();
  return (
    <section
      id="competences"
      className="skills-section shell section-space"
      aria-labelledby="skills-title"
    >
      <Reveal className="section-heading" at={15}>
        <div>
          <p className="eyebrow section-kicker">03 / Expertise</p>
          <h2 id="skills-title">
            <Lines
              lines={
                lang === "fr"
                  ? ["La bonne stack.", "Pour le bon usage."]
                  : ["The right stack.", "For the right job."]
              }
            />
          </h2>
        </div>
        <p>
          {lang === "fr"
            ? "Un socle full-stack, enrichi sur le terrain. Chaque outil est relié à un usage concret."
            : "A full-stack foundation, strengthened in practice. Every tool connects to a real use case."}
        </p>
      </Reveal>
      <TechMarquee />
    </section>
  );
}
