import { useRef, useState, type FormEvent } from "react";
import { ArrowUpRight, ArrowRight } from "lucide-react";
import { useT } from "@/i18n";
import Reveal from "@/components/motion/Reveal";
import Lines from "@/components/motion/Lines";

/* Un peu plus que le délai du serveur (20 s, api/contact.mjs) : le visiteur lit
   sa réponse plutôt qu'une coupure. */
const TIMEOUT_MS = 25_000;

type State = "idle" | "loading" | "success" | "error";
type ErrorKey =
  | "errorMsg"
  | "errorNetwork"
  | "errorTimeout"
  | "errorEmail"
  | "errorMissing"
  | "errorTooLong"
  | "errorLimit";

const ERROR_BY_REASON: Record<string, ErrorKey> = {
  bad_email: "errorEmail",
  missing_fields: "errorMissing",
  too_long: "errorTooLong",
  rate_limited: "errorLimit",
  timeout: "errorTimeout",
};

const EMAIL =
  import.meta.env.VITE_CONTACT_EMAIL ?? "andrianmanantena@gmail.com";
const PHONE_RAW = import.meta.env.VITE_CONTACT_PHONE ?? "+261 38 46 090 25";

/* La variable d'env arrive parfois sans espaces (+261384609025) : on regroupe
   les chiffres pour l'affichage, le lien tel: garde la forme brute. */
const PHONE_TEL = PHONE_RAW.replace(/[^\d+]/g, "");
const groups = PHONE_TEL.match(/^\+261(\d{2})(\d{2})(\d{3})(\d{2})$/);
const PHONE = groups ? `+261 ${groups.slice(1).join(" ")}` : PHONE_RAW;

export default function ContactSection() {
  const { t, lang } = useT();
  const [state, setState] = useState<State>("idle");
  const [error, setError] = useState<ErrorKey>("errorMsg");
  const emailRef = useRef<HTMLInputElement>(null);
  const emailRefused = state === "error" && error === "errorEmail";

  function fail(key: ErrorKey) {
    setError(key);
    setState("error");
    if (key === "errorEmail") emailRef.current?.focus();
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    if (state === "loading" || data.get("consent") !== "on") return;
    setState("loading");

    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), TIMEOUT_MS);
    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          Object.fromEntries(
            ["name", "email", "subject", "message", "hp_ref"].map((key) => [
              key,
              data.get(key),
            ]),
          ),
        ),
        signal: controller.signal,
      });
      const result = await response.json().catch((reason) => {
        if (controller.signal.aborted) throw reason;
        return null;
      });
      if (!response.ok || result?.result !== "success") {
        fail(ERROR_BY_REASON[result?.reason] ?? "errorMsg");
        return;
      }
      setState("success");
      form.reset();
    } catch {
      fail(controller.signal.aborted ? "errorTimeout" : "errorNetwork");
    } finally {
      window.clearTimeout(timer);
    }
  }
  return (
    <section
      id="contact"
      className="contact-section shell section-space"
      aria-labelledby="contact-title"
    >
      <Reveal at={15}>
        <p className="eyebrow section-kicker">
          05 /{" "}
          {lang === "fr"
            ? "La suite commence ici"
            : "The next chapter starts here"}
        </p>
        <a className="contact-invitation" href={`mailto:${EMAIL}`}>
          <h2 id="contact-title">
            <Lines
              lines={
                lang === "fr"
                  ? [
                      "Et si on",
                      <span key="accent" className="title-accent">
                        construisait
                      </span>,
                      "la suite ?",
                    ]
                  : [
                      "Let’s build",
                      <span key="accent" className="title-accent">
                        what comes
                      </span>,
                      "next.",
                    ]
              }
            />
          </h2>
          <ArrowUpRight
            className="contact-arrow"
            strokeWidth={1}
            aria-hidden="true"
          />
        </a>
        <div className="contact-bottom">
          <div>
            <p className="contact-description">
              {lang === "fr"
                ? "Une équipe à rejoindre, un produit à faire évoluer ou une idée à concrétiser. Parlons-en."
                : "A team to join, a product to evolve or an idea to bring to life. Let’s talk."}
            </p>
            <a href={`mailto:${EMAIL}`} className="contact-email">
              {EMAIL}
              <ArrowUpRight size={20} />
            </a>
          </div>
          <div className="contact-socials">
            <a
              href="https://github.com/joharymanantena1-ux"
              target="_blank"
              rel="noopener noreferrer"
            >
              GitHub
              <ArrowUpRight size={16} />
            </a>
            <a
              href="https://www.linkedin.com/in/johary-andrianjafinoro-73b29b3a3"
              target="_blank"
              rel="noopener noreferrer"
            >
              LinkedIn
              <ArrowUpRight size={16} />
            </a>
            <a href={`tel:${PHONE_TEL}`}>
              {PHONE}
              <ArrowUpRight size={16} />
            </a>
            <span className="eyebrow">Antananarivo · Madagascar</span>
          </div>
        </div>
      </Reveal>
      <details className="contact-form-details">
        <summary>
          {lang === "fr"
            ? "Vous préférez un formulaire ?"
            : "Prefer a contact form?"}
        </summary>
        <form
          onSubmit={submit}
          /* Écrire de nouveau efface le verdict du message précédent. */
          onInput={() => {
            if (state === "success" || state === "error") setState("idle");
          }}
          className="contact-form"
        >
          <div className="form-grid">
            <label>
              {t("contact.name")}
              <input
                name="name"
                autoComplete="name"
                required
                maxLength={120}
                placeholder={t("contact.namePh")}
              />
            </label>
            <label>
              {t("contact.email")}
              <input
                ref={emailRef}
                aria-invalid={emailRefused || undefined}
                aria-describedby={emailRefused ? "contact-verdict" : undefined}
                name="email"
                type="email"
                autoComplete="email"
                required
                maxLength={254}
                placeholder={t("contact.emailPh")}
              />
            </label>
          </div>
          <label>
            {t("contact.subject")}
            <input
              name="subject"
              required
              maxLength={200}
              placeholder={t("contact.subjectPh")}
            />
          </label>
          <label>
            {t("contact.message")}
            <textarea
              name="message"
              required
              rows={4}
              maxLength={10000}
              placeholder={t("contact.messagePh")}
            />
          </label>
          <div className="honeypot" aria-hidden="true">
            <label>
              Leave this field empty
              <input name="hp_ref" tabIndex={-1} autoComplete="off" />
            </label>
          </div>
          <label className="consent-checkbox">
            <input name="consent" type="checkbox" required />
            {t("contact.consent")}
          </label>
          <div className="form-submit">
            <button
              className="button-primary"
              /* Pas `disabled` : le bouton perdrait le focus clavier. */
              aria-disabled={state === "loading"}
            >
              {state === "loading" ? t("contact.sending") : t("contact.send")}
              <ArrowRight size={18} />
            </button>
            <p
              id="contact-verdict"
              role={state === "error" ? "alert" : "status"}
            >
              {state === "success"
                ? t("contact.successMsg")
                : state === "error"
                  ? t(`contact.${error}`)
                  : ""}
            </p>
          </div>
        </form>
      </details>
    </section>
  );
}
