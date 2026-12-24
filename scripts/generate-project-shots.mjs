/**
 * Images des dessins des projets, public/images/projects/ : chaque plan, avant
 * et après son animation, en français et en anglais. Rendues par le navigateur
 * depuis ProjectArt.tsx, avec les polices du site.
 *
 * Usage : node scripts/generate-project-shots.mjs, à relancer si un dessin, une
 * couleur ou un cadrage (components/projects/shots.ts) change.
 */
import { mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";
import sharp from "sharp";
import { createServer } from "vite";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
/* Net jusqu'à une carte de 900 px sur un écran Retina. */
const SCALE = 2.8;

const server = await createServer({
  root: ROOT,
  server: { host: "127.0.0.1", port: 8123 },
  logLevel: "error",
});
await server.listen();
const { projects } = await server.ssrLoadModule("/src/data/projects.ts");
const { CROP, PLANES, STATES, shotPath } = await server.ssrLoadModule(
  "/src/components/projects/shots.ts",
);
const browser = await chromium.launch({ channel: "chrome" });
await mkdir(path.join(ROOT, "public/images/projects"), { recursive: true });

let total = 0;
const pages = { en: "/", fr: "/fr" };
for (const [lang, url] of Object.entries(pages)) {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: SCALE,
  });
  await page.addInitScript(() => sessionStorage.setItem("jm-intro", "1"));
  await page.goto(`http://127.0.0.1:8123${url}`);
  await page.waitForSelector(".project .plane svg");
  await page.evaluate(async () => {
    await document.fonts.ready;
    /* Les dessins sortent de la page, qui disparaît : un identifiant en double
       casserait leurs découpes. */
    window.drawings = {};
    for (const svg of document.querySelectorAll(".project .plane svg")) {
      const project = svg.closest(".project").className.match(/is-(\w+)/)[1];
      const plane = svg.parentElement.className.match(/is-(\w+)/)[1];
      window.drawings[`${project}-${plane}`] = svg;
      svg.remove();
    }
    document.getElementById("root").style.display = "none";
    document.documentElement.style.background = document.body.style.background =
      "none";
  });
  for (const { key } of projects)
    for (const plane of PLANES)
      for (const state of STATES) {
        /* Le dessin seul, à sa taille, sur un fond transparent. Le masque des
           logos est une image : elle est déjà chargée par la page. */
        await page.evaluate(
          ([name, layer, step]) => {
            document.getElementById("shot")?.remove();
            const svg = window.drawings[`${name}-${layer}`];
            const box = document.createElement("div");
            box.id = "shot";
            box.className = "project";
            if (step === "end") box.dataset.seen = "";
            box.style.cssText =
              "position:fixed;inset:0 auto auto 0;z-index:999;width:640px;height:400px";
            svg.style.cssText = "display:block;width:640px;height:400px";
            box.append(svg);
            document.body.append(box);
          },
          [key, plane, state],
        );
        await page.waitForTimeout(120);
        const shot = await page.screenshot({
          clip: CROP[plane],
          omitBackground: true,
        });
        const file = path.join(
          ROOT,
          "public",
          shotPath(key, lang, plane, state),
        );
        const [avif, webp] = await Promise.all([
          sharp(shot)
            .avif({ quality: 62, chromaSubsampling: "4:4:4", effort: 6 })
            .toFile(`${file}.avif`),
          sharp(shot).webp({ quality: 88, effort: 6 }).toFile(`${file}.webp`),
        ]);
        total += lang === "fr" ? avif.size : 0;
        console.log(path.basename(file), avif.size, webp.size);
      }
  await page.close();
}
console.log(`AVIF chargés par une page : ${Math.round(total / 1024)} Kio`);
await browser.close();
await server.close();
