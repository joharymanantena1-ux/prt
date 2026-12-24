import { useRef } from "react";
import { useT } from "@/i18n";
import { PATH, usePath, WIDTH } from "@/motion/usePath";

export default function AboutSection() {
  const { t, lang } = useT();
  const path = useRef<HTMLDivElement>(null);
  usePath(path);
  return (
    <section id="apropos" className="about" aria-labelledby="about-title">
      <div className="cookies-place" />
      <div className="grid">
        <h2 id="about-title" tabIndex={-1}>
          {t.about.title}
        </h2>
        <div className="about-body">
          <p className="about-text">
            {t.about.before}
            <em>{t.about.accent}</em>
            {t.about.after}
          </p>
          <h3 className="sr-only">{t.about.path}</h3>
          <div ref={path} className="path">
            <svg
              viewBox={`0 0 ${WIDTH} 100`}
              preserveAspectRatio="none"
              aria-hidden="true"
              focusable="false"
            >
              <path d={PATH} vectorEffect="non-scaling-stroke" />
            </svg>
            <span className="path-dot" aria-hidden="true" />
            <ul>
              {t.about.steps.map((step, index) => (
                <li key={index} data-lit={index ? undefined : ""}>
                  <span className="path-when">{step.when}</span>
                  <span className="path-where">{step.where}</span>
                  <span className="path-what">{step.what}</span>
                </li>
              ))}
            </ul>
          </div>
          {__CV__ && (
            <a
              className="text-link path-cv"
              href={`/cv/johary-manantena-${lang}.pdf`}
              download
            >
              {t.about.cv}
            </a>
          )}
        </div>
      </div>
    </section>
  );
}
