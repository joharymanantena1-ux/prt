import { useEffect, useRef, useState } from "react";
import { useT } from "@/i18n";
import { EMAIL, GITHUB, LINKEDIN } from "@/contact";
import { useMagnetic } from "@/motion/hooks";
import Waves, { Fill } from "@/components/Waves";

/* L'adresse se coupe avant le « @ » quand l'écran est étroit. */
const [NAME, DOMAIN] = EMAIL.split("@");

export default function ContactSection() {
  const { t } = useT();
  const mail = useRef<HTMLAnchorElement>(null);
  const write = useRef<HTMLAnchorElement>(null);
  const [copied, setCopied] = useState(false);
  useMagnetic(write);
  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 3000);
    return () => window.clearTimeout(timer);
  }, [copied]);

  /* Copie refusée par le navigateur : l'adresse est sélectionnée, prête à être
     copiée à la main. */
  const select = () => window.getSelection()?.selectAllChildren(mail.current!);
  const copy = () => {
    if (!navigator.clipboard) return select();
    navigator.clipboard.writeText(EMAIL).then(() => setCopied(true), select);
  };
  const href = `mailto:${EMAIL}?subject=${encodeURIComponent(t.contact.subject)}`;
  const external = { target: "_blank", rel: "noopener noreferrer" };
  return (
    <>
      <Waves className="is-contact" />
      <section id="contact" className="contact" aria-labelledby="contact-title">
        <h2 id="contact-title" tabIndex={-1}>
          {t.contact.title}
        </h2>
        <div className="grid">
          <p className="contact-line">{t.contact.line}</p>
          <div className="contact-ways">
            <a ref={mail} className="contact-mail" href={href}>
              {NAME}
              <wbr />@{DOMAIN}
            </a>
            <div className="contact-actions">
              <a ref={write} className="button is-forest is-liquid" href={href}>
                <Fill />
                <span>{t.contact.write}</span>
              </a>
              {/* Les deux textes tiennent la même place : la confirmation ne
                  change pas la largeur du bouton. */}
              <button
                type="button"
                className="button contact-copy needs-js"
                data-copied={copied ? "" : undefined}
                onClick={copy}
              >
                <span>{t.contact.copy}</span>
                <span>{t.contact.copied}</span>
              </button>
              <span className="sr-only" role="status">
                {copied ? t.contact.copied : ""}
              </span>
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
        </div>
      </section>
    </>
  );
}
