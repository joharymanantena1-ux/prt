import { flushSync } from "react-dom";
import { projects, otherProjects } from "@/data/projects";
import { dicts, type Lang } from "@/i18n/routes";
import { reducedMotion, settled } from "./media";

/* Changement de langue : chaque texte sort par le haut de sa ligne et sa
   traduction y entre par le bas. 0,3 s en tout, et rien d'autre ne bouge. */
const OUT = 120;
const IN = 180;

/** Les textes qui diffèrent d'une langue à l'autre. Un nom propre reste posé. */
const translated = (lang: Lang) => {
  const other = lang === "fr" ? "en" : "fr";
  const words = new Set<string>();
  const compare = (mine: unknown, theirs: unknown) => {
    if (typeof mine === "string") {
      if (mine !== theirs) words.add(mine.trim());
    } else if (mine && typeof mine === "object")
      for (const key of Object.keys(mine)) compare(mine[key], theirs?.[key]);
  };
  compare(dicts[lang], dicts[other]);
  for (const project of [...projects, ...otherProjects])
    for (const text of Object.values(project))
      if (text && typeof text === "object" && lang in text)
        compare(text[lang], text[other]);
  return words;
};

/** Les blocs de texte à l'écran dont la langue change. */
const blocksOf = (lang: Lang) => {
  const words = translated(lang);
  const blocks = new Set<HTMLElement>();
  const texts = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (texts.nextNode()) {
    if (!words.has(texts.currentNode.nodeValue!.trim())) continue;
    let block = texts.currentNode.parentElement!;
    if (block.closest("svg, .sr-only, dialog:not([open])")) continue;
    while (getComputedStyle(block).display === "inline")
      block = block.parentElement!;
    const box = block.getBoundingClientRect();
    if (box.width && box.bottom > 0 && box.top < window.innerHeight)
      blocks.add(block);
  }
  return [...blocks].filter(
    (block) => ![...blocks].some((el) => el !== block && el.contains(block)),
  );
};

/* Le masque suit le texte en sens inverse : il reste sur la ligne. La hauteur
   est celle du texte, sa case peut être plus haute. */
const mask = (el: HTMLElement) => {
  const range = document.createRange();
  range.selectNodeContents(el);
  const text = range.getBoundingClientRect().height;
  const below = Math.max(0, el.getBoundingClientRect().height - text);
  const at = (shift: number) => ({
    translate: `0 ${shift}px`,
    clipPath: `inset(calc(${Math.max(0, -shift)}px - 0.2em) -0.5em calc(${below + Math.max(0, shift)}px - 0.2em))`,
  });
  // Un peu plus que la hauteur : le débord du masque est vide aussi.
  const far = text * 1.05 + 8;
  return { above: at(-far), rest: at(0), below: at(far) };
};

/** Le premier texte lu, et sa hauteur à l'écran : il ne doit pas bouger. */
const readingPoint = (blocks: HTMLElement[]) => {
  const inPage = blocks.filter((el) => el.closest("main, footer"));
  const tops = inPage.map((el) => el.getBoundingClientRect().top);
  const first = tops.findIndex((top) => top > 72);
  const text = inPage[first];
  const section = [...document.querySelectorAll("main > section")]
    .reverse()
    .find((el) => el.getBoundingClientRect().top <= 80);
  const before = section?.getBoundingClientRect();
  const ratio = before ? -before.top / before.height : 0;
  return () => {
    let shift = 0;
    if (text?.isConnected)
      shift = text.getBoundingClientRect().top - tops[first];
    else if (section) {
      const { top, height } = section.getBoundingClientRect();
      shift = top + ratio * height;
    }
    if (shift) window.scrollBy({ top: shift, behavior: "instant" });
  };
};

let phase: "" | "out" | "in" = "";

export async function slideLanguage(from: Lang, to: Lang, change: () => void) {
  // Le texte sort déjà : ce clic demande la même langue.
  if (phase === "out") return;
  const blocks = blocksOf(from);
  const stay = readingPoint(blocks);
  const swap = () => {
    flushSync(change);
    stay();
  };
  if (phase || reducedMotion() || document.hidden || !document.body.animate)
    return swap();
  let leaving: Animation[] = [];
  try {
    phase = "out";
    // Toutes les mesures d'abord, les animations ensuite.
    const masks = blocks.map(mask);
    leaving = blocks.map((el, i) =>
      el.animate([masks[i].rest, masks[i].above], {
        duration: OUT,
        easing: "cubic-bezier(.5,0,.75,0)",
        fill: "forwards",
      }),
    );
    await Promise.all(leaving.map((animation) => settled(animation, OUT)));
  } finally {
    // Quoi qu'il arrive, la langue demandée est affichée.
    leaving.forEach((animation) => animation.cancel());
    phase = "in";
    swap();
  }
  const coming = blocksOf(to);
  const masks = coming.map(mask);
  await Promise.all(
    coming.map((el, i) =>
      settled(
        el.animate([masks[i].below, masks[i].rest], {
          duration: IN,
          easing: "cubic-bezier(.25,1,.5,1)",
        }),
        IN,
      ),
    ),
  );
  phase = "";
}
