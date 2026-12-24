import { useT } from "@/i18n";
import Logo from "@/components/Logo";
import { openCookieSettings } from "@/cookies";

export default function Footer() {
  const { t } = useT();
  return (
    <footer className="footer">
      <Logo />
      <p>© {__BUILD_YEAR__} Johary Manantena</p>
      <button type="button" onClick={openCookieSettings}>
        {t.cookies.settings}
      </button>
      <div className="cookies-place" />
      <a href="#accueil">{t.footer.top}</a>
    </footer>
  );
}
