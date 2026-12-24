# Forest and lemon

The direction was chosen by the owner. These are its rules.

## Idea

One curve runs through the page. It draws the logo in a single stroke, sits behind the
portrait, and becomes the waves between sections, up to the lemon one that fills contact.

## Colours

| Name        | Value     | Use            |
| ----------- | --------- | -------------- |
| `--bg`      | `#0f2a22` | page           |
| `--surface` | `#163a2f` | plates, blocks |
| `--leaf`    | `#2c5a48` | second wave    |
| `--text`    | `#eef3e6` | text           |
| `--muted`   | `#a9bdb0` | secondary text |
| `--accent`  | `#d4f24a` | lemon          |

- Lemon is for the contact button, key words, transitions, one detail per
  illustration and the focus outline: 10% of a still screen at most.
- Text on lemon is always forest.
- Contact is the only inverted section. It is as tall as its content: title, sentence, address, two buttons, two links.
- No gradient, glow, purple or blue. Lines are the text colour at 40%.
- AA contrast everywhere.

## Type

Syne 700 for headings, very large and tight. Inter for text, 15 px minimum.
Self-hosted, `font-display: swap`. Names are sized on the width they must fill.

## Grid

12 columns. Content starts on column 5 in every section after the hero, titles sit on
the left. The photo runs from column 8 to the edge, and **nothing is ever placed over
it**: the navigation bar stops at its edge while the hero is on screen.

## Logo

The ribbon: J then M in one round stroke, `RIBBON` in
[Logo.tsx](src/components/Logo.tsx). Lemon on forest, forest on lemon, `--surface`
behind the portrait. Icons use the same curve, taller and thicker, readable at 16 px.
It is traced once when the site opens and again on hover.

## Waves

[Waves.tsx](src/components/Waves.tsx): two greens, a thin lemon line, then a wave in the
colour of the next section. 160 px high, 80 px on phones. The paths never change, only
transforms move. Scrolling swells them by 30% at most. No line may show between a wave
and the section it opens.

## From the hero to the projects

The portrait darkens to 45% at most. The job and button rise and are gone before the wave
touches them, the name follows. When the wave reaches the shoulders the portrait sinks a
little with it and fades into the forest, almost invisible before the neck. Then one forest wave (`#163a2f`) edged with a 3 px lemon line climbs over them in
0.8 screen of scroll and flattens as it reaches the top. No lemon surface. The three cards climb with it, stacked, then open as a
fan to their places on the ribbon; phones have the wave alone. With reduced motion the wave is a fixed separation.

## Projects

A gallery on the ribbon. The centre card is straight and 58% wide; its neighbours sit
on the same curve, at 0.78, tilted by 6° and sunk into a plain green, `#17503d`, never a grey veil. One formula,
[ribbon.ts](src/components/projects/ribbon.ts), draws the ribbon and places the cards.
Card grounds, in order: `#163a2f`, `#1d4438`, `#2c5a48`. Text is always under the card,
on plain forest, never on a drawing or across two colours. On phones the cards are
swiped and the next one shows. No lemon panel, no jump.

Drawings are light screens in the theme's greens, with one lemon detail. No figure, no
client data, and the word "Illustration" next to each. A card arrives with its drawing in
place and nothing ever leaves it. When it reaches the centre, details move once, in 1.2 s at
most: the lipstick lifts and the button is pressed (BeautyBay), the report is signed and its
note arrives (Levitation), the shuttle follows the route (Konecta).

A device that cannot keep up gets the light mode by itself: still drawings, still waves and
the dot at rest on the current job.

## About

One sentence, then the five lines of the path. A ribbon in `--leaf` runs beside them, one bend
per line. A lemon dot goes down it, stops at each line and lights it. Without motion it stays
on the current job.

## Motion

The gallery is moved by the scroll and can be played backwards. The sweep, 0.6 s at
most, is for contact and opening a project. Changing language slides each text inside
its line, 0.3 s, and nothing else moves. Everything else is quiet:
lines of the name rising, a contact button that follows the mouse by 8 px. In contact, the
"M’écrire" button does the same and a small wave in `--leaf` fills it on hover and keyboard
focus, 0.5 s, then goes down. By touch it is only pressed. Only `transform`, `opacity` and `clip-path` move. The page
is still at rest except for the skills band, which stops on hover, focus and with its
button.

## Cookies

One line and two identical buttons, without a box, in a place that is empty anyway. It never
covers a text or a button and never moves the page.

## Browsers

On phones the hero darkens and the wave flattens with scroll-driven animations. Without
them the wave still climbs over the hero, at the speed of the page.
Everything else works in current Chrome, Safari and Firefox.
