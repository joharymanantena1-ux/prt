import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react-swc";
import { existsSync, readFileSync } from "fs";
import path from "path";

const dist = path.resolve(import.meta.dirname, "dist");
/* La même politique de sécurité qu'en ligne : les tests passent dessous. */
const policy: string = JSON.parse(
  readFileSync(path.resolve(import.meta.dirname, "vercel.json"), "utf8"),
)
  .headers.flatMap((rule: { headers: unknown[] }) => rule.headers)
  .find(
    (header: { key: string }) => header.key === "Content-Security-Policy",
  ).value;

/**
 * Deux adresses, un seul code : / (anglais) et /fr (français).
 * - `npm run dev` : /fr et les adresses inconnues servent index.html, avec le
 *   <head> de la bonne page.
 * - `npm run preview` : une adresse inconnue répond 404.html avec le statut
 *   404, comme Vercel, et la politique de sécurité de vercel.json s'applique.
 */
const pages = (): Plugin => ({
  name: "pages",
  configureServer(server) {
    return () => {
      server.middlewares.use(async (req, res, next) => {
        const url = new URL(req.originalUrl ?? "/", "http://localhost");
        if (/\.\w+$/.test(url.pathname) && url.pathname !== "/index.html")
          return next();
        try {
          const { head } = await server.ssrLoadModule("/src/head.ts");
          const { routeOf } = await server.ssrLoadModule("/src/i18n/routes.ts");
          const route = routeOf(url.pathname);
          const template = readFileSync(
            path.resolve(import.meta.dirname, "index.html"),
            "utf8",
          )
            .replace('lang="en"', `lang="${route.lang}"`)
            .replace("<!--head-->", head(route));
          res.statusCode = route.page === "404" ? 404 : 200;
          res.setHeader("Content-Type", "text/html");
          res.end(await server.transformIndexHtml(url.pathname, template));
        } catch (error) {
          next(error);
        }
      });
    };
  },
  configurePreviewServer(server) {
    server.middlewares.use((_, res, next) => {
      res.setHeader("Content-Security-Policy", policy);
      next();
    });
    return () => {
      server.middlewares.use((req, res, next) => {
        const { pathname } = new URL(req.url ?? "/", "http://localhost");
        const file = pathname === "/" ? "/index.html" : pathname;
        if (existsSync(path.join(dist, file))) return next();
        res.statusCode = 404;
        res.setHeader("Content-Type", "text/html");
        res.end(readFileSync(path.join(dist, "404.html")));
      });
    };
  },
});

export default defineConfig(({ isSsrBuild }) => ({
  appType: "mpa",
  // Sur cette machine seulement : ouvert au réseau, le serveur de développement
  // laisserait un voisin exécuter du code. Pour un essai sur téléphone, `preview`.
  server: { host: "localhost", port: 8080 },
  plugins: [react(), pages()],
  define: {
    __BUILD_YEAR__: new Date().getFullYear(),
    // Le bouton du CV n'apparaît que si les deux fichiers sont là.
    __CV__: ["fr", "en"].every((lang) =>
      existsSync(
        path.resolve(
          import.meta.dirname,
          `public/cv/johary-manantena-${lang}.pdf`,
        ),
      ),
    ),
  },
  resolve: { alias: { "@": path.resolve(import.meta.dirname, "./src") } },
  build: {
    // Les mêmes navigateurs qu'avec Vite 5 : le réglage de Vite 8 écarterait
    // les Safari d'avant la version 16.4.
    target: ["es2020", "edge88", "firefox78", "chrome87", "safari14"],
    // Les masques des logos restent des fichiers : en base64 dans le code, ils
    // alourdiraient le premier chargement.
    assetsInlineLimit: 0,
    // Le rendu au build (dist-ssr) n'a pas besoin des fichiers publics.
    copyPublicDir: !isSsrBuild,
    rolldownOptions: isSsrBuild
      ? {}
      : {
          output: {
            // React change rarement : il garde son propre fichier en cache.
            codeSplitting: {
              groups: [
                {
                  name: "react-vendor",
                  test: /node_modules\/(react|react-dom|scheduler)\//,
                },
              ],
            },
          },
        },
  },
}));
