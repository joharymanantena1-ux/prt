# CLAUDE.md

Guidance for Claude Code when working in this repository.

## Commands

```bash
npm run dev           # Dev server on port 8080 (/ and /fr)
npm run build         # Client build, server build, then HTML pages → dist/
npm run preview       # Serve dist/ like Vercel does (404.html with status 404)
npm run lint
npm run typecheck
npm run format        # format:check to verify
npm run test:e2e      # Playwright on the built site: run `npm run build` first
                      # PORT=4180 npm run test:e2e if 4173 is taken
```

Node 22 (`.nvmrc`, `engines`). Hosted on Vercel: pushing a branch makes a
preview, pushing `main` publishes to production. There is no CI.

## What this is

Bilingual one-page portfolio. React 18, TypeScript, Vite. Runtime dependencies are
only `react`, `react-dom` and `lucide-react`: no router, UI kit or animation library.
The art direction, "Forest and lemon", is fixed by the owner: see
[DESIGN.md](DESIGN.md) before touching anything visual.

**Never invent content**: no project, figure, client or testimonial. Only paid or
in-company work is shown. The words full-stack, UI/UX and Big Data are banned by
the owner, and a test checks it.

## Pages and HTML

- `/` is English, `/fr` is French, anything else is the 404. **The address decides the
  language**: `routeOf` in [src/i18n/routes.ts](src/i18n/routes.ts). Nothing is stored.
- [scripts/prerender.mjs](scripts/prerender.mjs) writes `index.html`, `fr.html` and
  `404.html` at build time with [src/entry-server.tsx](src/entry-server.tsx), then
  [src/main.tsx](src/main.tsx) hydrates them. So the first render must not read
  `window`, storage or the date: do it in an effect.
- The security policy is in [vercel.json](vercel.json) and `npm run preview` applies it.
  No inline script is allowed except the one of `index.html`, by its hash: change that
  script and the build stops and prints the new hash to copy.
- [src/head.ts](src/head.ts) makes titles, sharing tags and structured data. Absolute
  addresses, the sitemap and `hreflang` need `VITE_SITE_URL` or Vercel's
  `VERCEL_PROJECT_PRODUCTION_URL`, so they are absent from a local build. To see them:
  `VITE_SITE_URL=https://jm-devs.vercel.app npm run build`.
  [check-seo.mjs](scripts/check-seo.mjs) stops the build when one is missing, and on Vercel
  when the address is unknown.

## Content

- [src/i18n/fr.ts](src/i18n/fr.ts) and [en.ts](src/i18n/en.ts): interface text. `en.ts`
  must have the same shape, TypeScript checks it.
- [src/data/projects.ts](src/data/projects.ts): the three projects of the gallery and the
  twelve others.
- [src/data/technologies.ts](src/data/technologies.ts): the sixteen logos and their
  size. Files are the brands' originals, never redrawn or recolored: sources in
  [src/assets/tech/README.md](src/assets/tech/README.md).
- [src/contact.ts](src/contact.ts): email and profiles. **No phone number
  anywhere**, a test checks it.
- Client logos are alpha masks made by
  [generate-logo-masks.mjs](scripts/generate-logo-masks.mjs).
- Photo: put the final one at `public/images/johary-new.jpg`, run
  `node scripts/generate-portrait.mjs` (crop and conversion only), then
  `node scripts/generate-og-image.mjs`. Until then the script uses a provisional photo.
- Icons: `node scripts/generate-brand-assets.mjs`.
- CV: put `johary-manantena-fr.pdf` and `johary-manantena-en.pdf` in `public/cv/` and
  build. The button shows only when both are there (`__CV__`). No phone number in them.

## Motion

- **Sweep** ([src/motion/sweep.ts](src/motion/sweep.ts)): lemon bands cover the screen, the
  change happens underneath, they leave. 0.6 s in all. Used for contact, opening a
  project and leaving the 404. A sweep is never cancelled and never blocks
  a click; requests made meanwhile are all applied.
- **Language** ([slide.ts](src/motion/slide.ts)): each text that differs slides out of its
  line and its translation slides in, 0.3 s in all. The first text read keeps its height on
  screen.
- **Path** ([usePath.ts](src/motion/usePath.ts)): a lemon dot goes down the ribbon of
  About, stops at each line and lights it. Adding a line? Change `LINES`, and the place
  of the dot in `index.css`.
- **Opening screen**: markup, CSS and script are in [index.html](index.html), so it is
  there at first paint. 1.5 s at most, once per session, skippable, never on a direct
  `#link`.
- **Hero to projects**: the projects section lies over the hero, which is sticky under it.
  On the gallery's sizes, [useGallery.ts](src/motion/useGallery.ts) moves
  `.gallery-plane` up during the first 0.8 screen (`ENTER`); on upright phones and
  tablets it is native CSS, `scroll(root)`. Everywhere else the wave (`RiseWave`) is a
  fixed separation. `#projets` lands after the passage thanks to `scroll-margin-top`,
  and `.hero-end` tells the bar where the hero stops.
- **Project gallery** ([useGallery.ts](src/motion/useGallery.ts)): from 1024×600 px and
  with motion allowed, the page scroll slides the cards along the ribbon. Arrows,
  buttons and dragging only move the scroll. Names and texts are the exception: a CSS
  transition on `data-on` and `data-told`, so that none is ever cut when the page stops. The condition is written twice, in the
  hook and in `index.css`, and so is the height of the track (0.8 + 3 × 0.4 +
  2 × 0.65 screens): keep both identical. Below that size the list is swiped.
  **Cards are images** (`public/images/projects/`, one per plane): the background of a
  drawing (`art-base`) never moves, so its image never leaves. The few details that move
  (`details` in `ProjectArt.tsx`) are always drawn over it, and play once when the card
  reaches the centre (`data-live`, 1.2 s at most): nothing is swapped, so nothing can
  flicker. Before `data-seen`, only what is meant to arrive is missing: the note, the
  signature, the shuttle's progress. Image and SVG are not smoothed alike, so the first
  images replace the SVG off screen or during a scroll. They are `decoding="sync"`,
  otherwise the card is painted empty first. Changed a background? Run
  `node scripts/generate-project-shots.mjs`. No layout read inside the frame loop:
  positions are measured on resize. Inside a drawing, animate `--shown`, never
  `transform` or `opacity` directly: Chrome would give every piece its own layer. The two planes share their card's layer: giving
  each its own made one frame in five late on machines without a GPU.
- **Light mode** ([pace.ts](src/motion/pace.ts)): over the last 90 frames of scrolling,
  when a quarter took over 50 ms or a third changed pace by more than 10 ms, `data-light`
  is set on `<html>` until the page is left: still drawings, still waves, no moving dot. A
  steady 30 frames per second (energy saver) keeps everything. `tests/portfolio.spec.ts`
  blocks it, so that a busy computer does not change the results;
  `tests/slow-device.spec.ts` tests it.
- **Liquid button** (`Fill` in [Waves.tsx](src/components/Waves.tsx)): the wave of the
  "M'écrire" button, a CSS transition on hover and keyboard focus, 0.5 s.
- Scroll-linked parallax is native CSS inside `@supports`.
- `html.js` guards every hidden starting state. The script in `index.html` removes it
  if the app has not started after 4 s, and `App.tsx` puts it back if it starts later, so **the CSS outside it must always be the finished
  state**. Reduced motion removes sweeps, the opening screen and the gallery.

## Project addresses

An open project is `#beautybay`, `#levitation` or `#konecta`. Opening pushes an
entry, browsing replaces it, closing goes back. See
[ProjectsSection.tsx](src/components/sections/ProjectsSection.tsx).

## Contact

[ContactSection.tsx](src/components/sections/ContactSection.tsx): the email address, a
button that opens an email with its subject filled in (`contact.subject`), a button that
copies the address, and the profiles. No form and no server function: removed on the
owner's decision. The site collects nothing, so no consent text is needed there. The
address is sized on its own width: check 320 px and 1024 px if it changes. On most screens
the section is shorter than the screen, so the bar keeps its page colours.

Google Analytics loads only after consent
([CookieConsent.tsx](src/components/CookieConsent.tsx)). The choice never lies over the page:
it takes an empty place (`.cookies-place`), in the bar from 768 px, above "À propos" on phones,
in the footer when reopened. The room in the bar is counted, 1024 px in French is the tightest:
keep its text short. A test scrolls the whole page to check that nothing is covered.

## Styles

Everything is in [src/index.css](src/index.css), hand-written with semantic class names.
Tailwind is there for its reset and `sr-only` only. Vite 8 compiles the CSS with Lightning
CSS: write `animation-timing-function` and the like apart when an animation has no name, the
shorthand would become `none`. TypeScript is loose on purpose
(`strict: false`): do not tighten it without being asked.
