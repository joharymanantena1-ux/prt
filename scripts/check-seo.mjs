/**
 * Relit un build de production et rend la liste de ce qui manque pour le
 * partage et le référencement : balises des deux pages, données structurées,
 * image, sitemap.xml et robots.txt. Une liste vide veut dire que tout est là.
 * Lancé par scripts/prerender.mjs, qui arrête le build sinon.
 */
import { access, readFile } from "node:fs/promises";
import path from "node:path";

const NAME = "Johary Manantena";
const JOB = "Software Engineer";
const PROFILES = [
  ["LinkedIn", /^https:\/\/www\.linkedin\.com\/in\/[\w-]+$/],
  ["GitHub", /^https:\/\/github\.com\/[\w-]+$/],
];

/** Les attributs de chaque balise `name` du <head>. */
const tagsOf = (head, name) =>
  [...head.matchAll(new RegExp(`<${name}\\s([^>]*?)/?>`, "g"))].map(([, all]) =>
    Object.fromEntries(
      [...all.matchAll(/([\w-]+)="([^"]*)"/g)].map(([, key, value]) => [
        key.toLowerCase(),
        value,
      ]),
    ),
  );

/** Ce qui manque dans une page, dont `url` est l'adresse publique. */
export function missingInPage(html, url, siteUrl) {
  const missing = [];
  const need = (ok, what) => ok || missing.push(what);
  const head = html.slice(0, html.indexOf("</head>"));
  const metas = tagsOf(head, "meta");
  const links = tagsOf(head, "link");
  /* Une balise, une seule fois : en double, les robots choisiraient. */
  const meta = (name) => {
    const found = metas.filter((tag) => (tag.property ?? tag.name) === name);
    return found.length === 1 ? found[0].content : "";
  };
  const link = (rel, lang) => {
    const found = links.filter(
      (tag) => tag.rel === rel && tag.hreflang === lang,
    );
    return found.length === 1 ? found[0].href : "";
  };

  need(/<title>[^<]+<\/title>/.test(head), "title");
  need(link("canonical") === url, "canonical");
  need(link("alternate", "en") === `${siteUrl}/`, "hreflang en");
  need(link("alternate", "fr") === `${siteUrl}/fr`, "hreflang fr");
  need(link("alternate", "x-default") === `${siteUrl}/`, "hreflang x-default");
  need(meta("og:url") === url, "og:url");
  need(
    meta("og:image").startsWith(`${siteUrl}/og-image.jpg?v=`),
    "og:image, en adresse complète",
  );
  need(meta("og:image:width") === "1200", "og:image:width");
  need(meta("og:image:height") === "630", "og:image:height");
  need(meta("twitter:card") === "summary_large_image", "twitter:card");
  for (const name of [
    "description",
    "og:title",
    "og:description",
    "og:type",
    "og:locale",
    "og:image:alt",
  ])
    need(meta(name), name);

  const data = head.match(
    /<script type="application\/ld\+json">([\s\S]*?)<\/script>/,
  )?.[1];
  let person;
  try {
    person = JSON.parse(data)["@graph"].find(
      (item) => item["@type"] === "Person",
    );
  } catch {
    /* Absentes ou illisibles : signalées juste après. */
  }
  need(person, "données structurées");
  if (person) {
    need(person.name === NAME, "données structurées : nom");
    need(person.jobTitle === JOB, `données structurées : ${JOB}`);
    for (const [site, address] of PROFILES)
      need(
        person.sameAs?.some((profile) => address.test(profile)),
        `données structurées : ${site}`,
      );
    need(
      !/telephone|tel:|\+?261[\s.]?\d{2}/i.test(data),
      "données structurées sans téléphone",
    );
  }
  return missing;
}

/** Ce qui manque dans tout le build `dist`. */
export async function missingSeo(dist, siteUrl) {
  const missing = [];
  const read = (file) => readFile(path.join(dist, file), "utf8");
  if (!/^https:\/\/[^/]+$/.test(siteUrl))
    missing.push(`adresse publique en https (${siteUrl})`);
  const urls = [`${siteUrl}/`, `${siteUrl}/fr`];
  for (const [i, file] of ["index.html", "fr.html"].entries())
    for (const what of missingInPage(await read(file), urls[i], siteUrl))
      missing.push(`${file} : ${what}`);
  await access(path.join(dist, "og-image.jpg")).catch(() =>
    missing.push("og-image.jpg"),
  );
  const sitemap = await read("sitemap.xml").catch(() => "");
  for (const url of urls)
    if (!sitemap.includes(`<loc>${url}</loc>`))
      missing.push(`sitemap.xml : ${url}`);
  const robots = await read("robots.txt").catch(() => "");
  if (!robots.includes(`Sitemap: ${siteUrl}/sitemap.xml`))
    missing.push("robots.txt : Sitemap");
  return missing;
}
