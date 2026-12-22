# Design mockups: three directions for the new look (December 22, 2026)

The owner called the look that is live now ("Marked Work") "a bit abysmal" on four counts: too plain or empty; layout and spacing; fonts and colors; hard to use. Three designers each drew one direction for the same three screens: the practice sheet with a flagged line and a hint, a check-up card, and the skill tree.

| Folder | Name | The idea |
|---|---|---|
| `a/` | "Notebook, warmed up" | An open exercise book on a colored desk. The coach's page sits across a spiral binding, with the help as a sticky note level with the flagged line. |
| `b/` | "Studio" | A cool-grey desk and white panels with real edges. One violet means "press this". The coach panel is joined to the flagged line by a notch. |
| `c/` | **"Trail" (chosen)** | The line gutter is a trail: green through the lines that follow, an amber stop at the line to look at, dashed ahead. A "You are here" card, a check-up whose progress is a pin walking to a flag, and the tree as a climb. |

## Which one was chosen, and why

**C, "Trail".** It answers all four complaints best: the page is full and colorful; the work has a visible path down the lines; the next action is one obvious button, pinned on a phone; and the help sits right under or beside the flagged line. It held up at 1366 px (a Chromebook) and 390 px (a phone), in light and dark.

B was the close second and is calmer. The rebuild may borrow B's neutral surfaces where C's lavender gets heavy. A kept too much of the look the owner disliked.

The choice was made for the owner under their standing instruction; it is the first line of `docs/decisions-made-for-you.md`. The steps that build it are R1 to R9 in `docs/next-steps-prompt.md`.

## How to open them

Each folder holds:
- `practice.html`, `checkup.html`, `tree.html`: static pages. Open one in a browser straight from the folder. They load two or three web fonts from Google Fonts, so they need a connection to look right.
- `styles.css`: all colors as custom properties at the top (light, and dark under `[data-theme="dark"]`).
- `NOTE.md`: the designer's own note: idea, type, palette, layout.
- `shots/`: twelve screenshots, `<page>-<width>-<theme>.png`, at 1366x768 and 390x844, light and dark.

For dark, add `?theme=dark` to the address or press Display. `c/app.js` is only that switch.

The screenshots were made smaller for the repo: the 1366 px ones are at half their captured size, and all use 256 colors. Open the pages for the real colors.

## What these are not

- They are pictures of three states, not the app. Nothing in them checks math.
- They were not tested in Spanish, with Extra large text, in forced colors, at 320 px, by keyboard, with 9 or more lines, or with long help open. The rebuild steps must test each.
- Some words in them are sketches the designers made up ("Keep going", "follows", "Been here before?"). The app keeps its own strings unless a rebuild step says otherwise.
- The numbers on the tree (XP, streak, "4 of 10") are made up.
- Mockup C's coach card says "The slip: …", which is today's wording. Step Q3 changes that frame to "Look at: …".
- The designers' helper scripts (page generators, screenshot and contrast scripts) are not kept here, so a `NOTE.md` may name a file that is not in its folder.
