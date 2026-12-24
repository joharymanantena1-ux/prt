import { fr, type Dict } from "./fr";
import { en } from "./en";

export type Lang = "fr" | "en";
export type Bi = Record<Lang, string>;

export const dicts: Record<Lang, Dict> = { fr, en };

/* L'adresse décide de la page et de la langue : / en anglais, /fr en français,
   tout le reste est la page 404. */
export interface Route {
  page: "home" | "404";
  lang: Lang;
}
export const pathFor = (lang: Lang) => (lang === "fr" ? "/fr" : "/");
export const routeOf = (pathname: string): Route => {
  const path = pathname.replace(/(\.html)?\/*$/, "");
  if (path === "/fr") return { page: "home", lang: "fr" };
  return {
    page: path === "" || path === "/index" ? "home" : "404",
    lang: "en",
  };
};
