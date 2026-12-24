import { renderToString } from "react-dom/server";
import App from "./App";
import type { Route } from "./i18n/routes";

export { head } from "./head";

/** HTML d'une page, écrit au build par scripts/prerender.mjs. */
export const render = (route: Route) => renderToString(<App route={route} />);
