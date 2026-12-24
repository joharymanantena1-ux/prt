import {
  useEffect,
  useId,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import { CircleAlert } from "lucide-react";
import { useT } from "@/i18n";
import { EMAIL, GITHUB, LINKEDIN, PHONE, PHONE_TEL } from "@/contact";
import { useMagnetic, useSeen } from "@/motion/hooks";

/* Un peu plus que le délai du serveur (20 s, api/contact.mjs) : le visiteur lit
   sa réponse plutôt qu'une coupure. */
const TIMEOUT_MS = 25_000;

const FIELDS = ["name", "email", "message", "consent"] as const;
type Field = (typeof FIELDS)[number];
type Errors = Partial<Record<Field, true>>;
/** Verdict de l'envoi : une clé de `t.contact.errors`, ou le succès. */
type Verdict =
  | "missing_fields"
  | "too_long"
  | "rate_limited"
  | "timeout"
  | "network"
  | "generic"
  | "success";
type State = "idle" | "loading" | Verdict;
const REASONS = ["missing_fields", "too_long", "rate_limited", "timeout"];

/* Même règle que le serveur : une adresse avec un domaine complet. */
const EMAIL_RULE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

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

function Fault({ id, children }: { id: string; children: ReactNode }) {
  return (
    <p id={id} className="fault">
      <CircleAlert size={18} aria-hidden="true" />
      {children}
    </p>
  );
}

function ContactForm() {
  const { t } = useT();
  const id = useId();
  const form = useRef<HTMLFormElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const [state, setState] = useState<State>("idle");
  const [errors, setErrors] = useState<Errors>({});
  useMagnetic(button);

  const show = (found: Errors) => {
    setErrors(found);
    const first = FIELDS.find((field) => found[field]);
    if (first)
      form.current?.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
    return Boolean(first);
  };

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (state === "loading") return;
    const data = new FormData(event.currentTarget);
    const text = (key: string) => String(data.get(key) ?? "").trim();
    const found: Errors = {};
    if (!text("name")) found.name = true;
    if (!EMAIL_RULE.test(text("email"))) found.email = true;
    if (!text("message")) found.message = true;
    if (!data.get("consent")) found.consent = true;
    setState("idle");
    if (show(found)) return;

    setState("loading");
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), TIMEOUT_MS);
    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          Object.fromEntries(
            ["name", "email", "message", "hp_ref"].map((key) => [
              key,
              text(key),
            ]),
          ),
        ),
        signal: controller.signal,
      });
      const result = await response.json().catch((reason) => {
        if (controller.signal.aborted) throw reason;
        return null;
      });
      if (response.ok && result?.result === "success") {
        setState("success");
        form.current?.reset();
      } else if (result?.reason === "bad_email") {
        setState("idle");
        show({ email: true });
      } else
        setState(REASONS.includes(result?.reason) ? result.reason : "generic");
    } catch {
      setState(controller.signal.aborted ? "timeout" : "network");
    } finally {
      window.clearTimeout(timer);
    }
  }

  /* Attributs communs, avec le lien vers le message d'erreur du champ. */
  const field = (name: Field) => ({
    id: `${id}-${name}`,
    name,
    required: true,
    "aria-invalid": errors[name] || undefined,
    "aria-describedby": errors[name] ? `${id}-${name}-fault` : undefined,
  });
  const fault = (name: Field) =>
    errors[name] && (
      <Fault id={`${id}-${name}-fault`}>{t.contact.errors[name]}</Fault>
    );
  const failed = state !== "idle" && state !== "loading" && state !== "success";

  return (
    <form
      ref={form}
      className="contact-form needs-js"
      aria-label={t.contact.form}
      noValidate
      onSubmit={submit}
      /* Écrire de nouveau efface l'erreur du champ et le verdict précédent. */
      onInput={(event) => {
        const { name } = event.target as HTMLInputElement;
        if (errors[name as Field])
          setErrors(({ [name as Field]: _, ...rest }) => rest);
        if (state !== "loading") setState("idle");
      }}
    >
      <p className="contact-required">{t.contact.required}</p>
      <div className="field">
        <label htmlFor={`${id}-name`}>{t.contact.name}</label>
        <input {...field("name")} autoComplete="name" maxLength={120} />
        {fault("name")}
      </div>
      <div className="field">
        <label htmlFor={`${id}-email`}>{t.contact.email}</label>
        <input
          {...field("email")}
          type="email"
          autoComplete="email"
          maxLength={254}
        />
        {fault("email")}
      </div>
      <div className="field is-wide">
        <label htmlFor={`${id}-message`}>
          {t.contact.message}{" "}
          <span className="hint">{t.contact.messageHint}</span>
        </label>
        <textarea {...field("message")} rows={3} maxLength={10000} />
        {fault("message")}
      </div>
      <div className="trap" aria-hidden="true">
        <label>
          Leave this field empty
          <input name="hp_ref" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      <div className="field is-wide">
        <label className="consent">
          <input {...field("consent")} type="checkbox" />
          <span>{t.contact.consent}</span>
        </label>
        {fault("consent")}
      </div>
      <div className="contact-send is-wide">
        <button
          ref={button}
          className="button is-forest"
          /* Pas `disabled` : le bouton perdrait le focus clavier. */
          aria-disabled={state === "loading"}
        >
          <span>
            {state === "loading" ? t.contact.sending : t.contact.send}
          </span>
        </button>
        <div role="status" className="verdict">
          {state === "success" && t.contact.success}
        </div>
        <div role="alert" className="verdict">
          {failed && (
            <>
              <CircleAlert size={18} aria-hidden="true" />
              {t.contact.errors[state]}
            </>
          )}
        </div>
      </div>
    </form>
  );
}

export default function ContactSection() {
  const { t } = useT();
  const step = useRef<HTMLDivElement>(null);
  useSeen(step);
  const external = { target: "_blank", rel: "noopener noreferrer" };
  return (
    <>
      {/* Le premier bloc citron, qui glisse avant la section inversée. */}
      <div ref={step} className="contact-step" aria-hidden="true">
        <i />
      </div>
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
              <li>
                <a className="text-link" href={`tel:${PHONE_TEL}`}>
                  <span className="sr-only">{t.contact.phone} </span>
                  {PHONE}
                </a>
              </li>
            </ul>
          </div>
          <ContactForm />
        </div>
      </section>
    </>
  );
}
