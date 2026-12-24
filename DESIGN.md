# Forest and lemon

The direction was chosen by the owner. These are its rules.

## Idea

Lemon blocks sweep across a forest-green page. They open the site, uncover the
photo, change the project, and end up filling the last section: contact.

## Colours

| Name        | Value     | Use            |
| ----------- | --------- | -------------- |
| `--bg`      | `#0f2a22` | page           |
| `--surface` | `#163a2f` | plates, blocks |
| `--text`    | `#eef3e6` | text           |
| `--muted`   | `#a9bdb0` | secondary text |
| `--accent`  | `#d4f24a` | lemon          |

- Lemon is for the contact button, key words, transitions, one detail per
  illustration and the focus outline: 10% of a still screen at most.
- Text on lemon is always forest.
- Contact is the only inverted section.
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

JM drawn from Syne outlines, side by side. In a square icon, J sits above M, which
stays readable at 16 px.

## Motion

One signature, the sweep: 0.6 s at most, 0.4 s inside the project scene. Everything
else is quiet: lines of the name rising, a 4% drift on the photo, a contact button that
follows the mouse by 8 px. Only `transform`, `opacity` and `clip-path` move. The page
is still at rest except for the skills band, which stops on hover, focus and with its
button.

## Browsers

The photo drift needs scroll-driven animations. Without them the photo stays still.
Everything else works in current Chrome, Safari and Firefox.
