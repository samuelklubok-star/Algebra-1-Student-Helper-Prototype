# Direction B: "Studio"

**Idea.** The app is a workspace, not a worksheet. One cool-grey desk, white panels with real edges, and a single
electric violet that is only ever used for "press this" and "you are here". The student's lines sit in a ruled
table in the middle; the coach lives in a tinted side panel that is physically joined to the flagged line by a
notch. Every state has a shape, an icon and a word, so nothing depends on colour.

**Answers to the four complaints.**
1. Plain / empty: panels with borders and shadow, a tinted coach side, status chips, a filled check-up side panel, a
   status strip on the tree. Desk vs panel is 1.16:1 in tone but every panel has a 1px edge and a shadow; coach side vs sheet is tinted.
2. Layout: one 1238 px grid. Practice = one sheet: problem bar / lines + coach (452 px) / action bar. Tree = status
   strip, then map (360 px) beside the open region. Check-up = 5/7 split card.
3. Type and colour: no serif, no beige. Cool neutrals + violet; green only for done, amber only for "look again".
4. What to press: exactly one filled violet button per screen (Check my work / Keep going); the check-up has three
   equal big choice tiles because none of them should be favoured. Secondary buttons are outlined, quiet ones are violet text with an icon.

**Type.** Bricolage Grotesque 700/800 (titles, verdicts, numbers), Instrument Sans 400-700 (all UI and reading
text), Atkinson Hyperlegible Next (all math and line numbers). Sizes by role: 14 labels, 16 UI, 18 reading/hints,
20 math lines, 22 panel titles, 26-28 problem / question, 40 check-up title. Nothing under 14 px.

**Palette (light / dark).**
- canvas #ECEEF5 / #0C0E1A: the desk. panel #FFFFFF / #171A2C: sheets. panel-2 #F5F6FB / #1F233A: coach side, gutters, locked cards.
- ink #14162A / #F2F3FB reading text; ink-2 #4A4F69 / #B6BAD6 true secondary text; edge #868CA6 / #7C83AB control borders (3:1).
- accent #5235EA / #9A8AFF: the one filled action, "you are here", current tab; accent-ink #4A2FD8 / #B5A9FF quiet buttons; accent-soft #ECE8FF / #29255C.
- ok #0A7550 / #55D8A8 + ok-soft: a line follows, a skill is done (always with a tick).
- look #8A4A00 / #FFC76B text, look-mark #B96A00 / #F2AA3C icon and wavy underline, look-soft #FFF0D0 / #3A2B0E band: "look again". Never red.
- lock #5A5F7A / #A3A8C6: locked (dashed border + lock icon + word).

**Layout.**
- 1366x768: top bar 60, session strip 56, sheet 476 tall: problem bar, five 56 px rows + tool row on the left, coach
  panel on the right spanning those rows with its notch at line 4, action bar with Check my work (52 px) at y 556-608. All in view.
- 390x844: top bar wraps to name row + tab row; session is one 48 px row; the coach panel is the next element after
  line 4 (same DOM order), line 5 follows it; Check my work is a sticky bottom bar; What's next / See an example sit under the lines.
- Tree: bottom-up tiers ("Step 1" at the bottom) by column-reverse with DOM order Step 1 first. Each skill has a short
  id (E1..E9) and its card says "Needs E2", so prerequisites read without wires. Phone: map becomes a 2-column tile grid.
