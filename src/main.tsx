import { startTransition } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import App from "./App";
import { routeOf } from "./i18n/routes";
import "./index.css";

const root = document.getElementById("root")!;
const app = <App route={routeOf(window.location.pathname)} />;

/* Au build, le HTML de la page est déjà écrit (scripts/prerender.mjs). En
   transition, React le prend en main par petits morceaux : la page peut défiler
   entre deux. */
if (root.firstElementChild) startTransition(() => void hydrateRoot(root, app));
else createRoot(root).render(app);
