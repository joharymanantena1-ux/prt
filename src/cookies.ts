export const OPEN_COOKIES = "cookie-settings";
/** Rouvre le choix des cookies depuis le pied de page. */
export const openCookieSettings = () =>
  window.dispatchEvent(new Event(OPEN_COOKIES));
