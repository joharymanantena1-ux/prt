import { dicts, pathFor, type Lang, type Route } from "./i18n/routes";
import { PORTRAIT_AVIF, PORTRAIT_SIZES } from "./portrait";
import { GITHUB, LINKEDIN } from "./contact";

const escape = (text: string) =>
  text.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
const meta = (name: string, content: string, key = "name") =>
  `<meta ${key}="${name}" content="${escape(content)}" />`;
const og = (name: string, content: string) =>
  meta(`og:${name}`, content, "property");

/**
 * Titre, description, partage et données structurées d'une page. Les adresses
 * absolues ne sont écrites que si l'adresse publique du site est connue.
 */
export function head(
  { page, lang }: Route,
  siteUrl = "",
  imageVersion = "",
): string {
  if (page === "404")
    return [
      "<title>404 | Johary Manantena</title>",
      meta("description", "This page doesn’t exist. Cette page n’existe pas."),
      meta("robots", "noindex"),
    ].join("\n    ");

  const { title, description } = dicts[lang].meta;
  const other: Lang = lang === "fr" ? "en" : "fr";
  const locales = { fr: "fr_FR", en: "en_US" };
  const tags = [
    `<title>${escape(title)}</title>`,
    meta("description", description),
    `<link rel="preload" as="image" type="image/avif" imagesrcset="${PORTRAIT_AVIF}" imagesizes="${PORTRAIT_SIZES}" fetchpriority="high" />`,
    og("type", "website"),
    og("site_name", "Johary Manantena"),
    og("title", title),
    og("description", description),
    og("locale", locales[lang]),
    og("locale:alternate", locales[other]),
    meta("twitter:card", "summary_large_image"),
  ];
  if (!siteUrl) return tags.join("\n    ");

  const url = siteUrl + pathFor(lang);
  const image = `${siteUrl}/og-image.jpg?v=${imageVersion}`;
  const person = `${siteUrl}/#johary`;
  const graph = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": `${siteUrl}/#website`,
        url: `${siteUrl}/`,
        name: "Johary Manantena",
        inLanguage: ["en", "fr"],
      },
      {
        "@type": "ProfilePage",
        "@id": url,
        url,
        name: title,
        inLanguage: lang,
        isPartOf: { "@id": `${siteUrl}/#website` },
        mainEntity: { "@id": person },
      },
      {
        "@type": "Person",
        "@id": person,
        name: "Johary Manantena",
        jobTitle: "Software Engineer",
        url: `${siteUrl}/`,
        image: `${siteUrl}/images/portrait-1424.webp`,
        address: {
          "@type": "PostalAddress",
          addressLocality: "Antananarivo",
          addressCountry: "MG",
        },
        sameAs: [LINKEDIN, GITHUB],
      },
    ],
  };
  tags.push(
    `<link rel="canonical" href="${url}" />`,
    `<link rel="alternate" hreflang="en" href="${siteUrl}/" />`,
    `<link rel="alternate" hreflang="fr" href="${siteUrl}/fr" />`,
    `<link rel="alternate" hreflang="x-default" href="${siteUrl}/" />`,
    og("url", url),
    og("image", image),
    og("image:type", "image/jpeg"),
    og("image:width", "1200"),
    og("image:height", "630"),
    og("image:alt", "Johary Manantena, Software Engineer · AI Enthusiast"),
    `<script type="application/ld+json">${JSON.stringify(graph).replace(/</g, "\\u003c")}</script>`,
  );
  return tags.join("\n    ");
}
