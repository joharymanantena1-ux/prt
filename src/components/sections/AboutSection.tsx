import { useT } from "@/i18n";

export default function AboutSection() {
  const { t } = useT();
  return (
    <section id="apropos" className="about" aria-labelledby="about-title">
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
          <ul className="path">
            {t.about.steps.map((step) => (
              <li key={step.where}>
                <span className="path-when">{step.when}</span>
                <span className="path-where">{step.where}</span>
                <span className="path-what">{step.what}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
