import { useEffect, useState } from "react";
import { useT } from "@/i18n";
import { EMAIL, GITHUB, LINKEDIN } from "@/contact";
import Waves from "@/components/Waves";

function Copy() {
  const { t } = useT();
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 3000);
    return () => window.clearTimeout(timer);
  }, [copied]);
  return (
    <>
      <button
        type="button"
        className="text-link needs-js"
        onClick={() =>
          navigator.clipboard?.writeText(EMAIL).then(
            () => setCopied(true),
            // Copie refusée par le navigateur : l'adresse reste à l'écran.
            () => undefined,
          )
        }
      >
        {copied ? t.contact.copied : t.contact.copy}
      </button>
      <span className="sr-only" role="status">
        {copied ? t.contact.copied : ""}
      </span>
    </>
  );
}

export default function ContactSection() {
  const { t } = useT();
  const external = { target: "_blank", rel: "noopener noreferrer" };
  return (
    <>
      <Waves className="is-contact" />
      <section id="contact" className="contact" aria-labelledby="contact-title">
        <h2 id="contact-title" tabIndex={-1}>
          {t.contact.title}
        </h2>
        <div className="grid">
          <div className="contact-direct">
            <p className="contact-line">{t.contact.line}</p>
            <p>
              <a className="contact-mail" href={`mailto:${EMAIL}`}>
                {EMAIL}
              </a>
              <Copy />
            </p>
            <ul>
              <li>
                <a className="text-link" href={LINKEDIN} {...external}>
                  LinkedIn
                  <span className="sr-only"> ({t.projects.newTab})</span>
                </a>
              </li>
              <li>
                <a className="text-link" href={GITHUB} {...external}>
                  GitHub
                  <span className="sr-only"> ({t.projects.newTab})</span>
                </a>
              </li>
            </ul>
          </div>
        </div>
      </section>
    </>
  );
}
