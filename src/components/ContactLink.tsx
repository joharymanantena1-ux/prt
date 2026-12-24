import { useRef, type MouseEvent } from "react";
import { useT } from "@/i18n";
import { isPlainClick } from "@/motion/media";
import { useMagnetic } from "@/motion/hooks";
import { sweep } from "@/motion/sweep";

/** Va au contact sous le balayage, sans traverser la page. Le focus va sur le
 *  titre : sur téléphone, le clavier ne s'ouvre pas tout seul. */
const goToContact = () =>
  sweep(() => {
    if (window.location.hash !== "#contact")
      window.history.pushState(null, "", "#contact");
    document.getElementById("contact")?.scrollIntoView({ behavior: "instant" });
    document.getElementById("contact-title")?.focus({ preventScroll: true });
  });

/** Le seul appel à l'action du site. Sans JavaScript, une ancre normale. */
export default function ContactLink({
  className = "",
  onBefore,
}: {
  className?: string;
  onBefore?: () => void;
}) {
  const { t } = useT();
  const ref = useRef<HTMLAnchorElement>(null);
  useMagnetic(ref);
  return (
    <a
      ref={ref}
      href="#contact"
      className={`button contact-link ${className}`.trim()}
      onClick={(event: MouseEvent) => {
        if (!isPlainClick(event)) return;
        event.preventDefault();
        onBefore?.();
        void goToContact();
      }}
    >
      <span>{t.nav.contact}</span>
    </a>
  );
}
