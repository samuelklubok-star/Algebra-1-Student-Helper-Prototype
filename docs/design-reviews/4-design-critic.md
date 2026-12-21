# Independent Design Critic review (before), condensed faithfully

Evidence is in /tmp/claude-0/s/238035256457/scratchpad/redesign/before/.

## The tests
- **Logo test:** without the name it's cream, teal pills, Nunito/Lexend and white rounded cards, so any 2024 app. The
  only identity is the graph-paper sheet with its red margin rule and line numbers.
- **Interchangeability test:** "Today's session / quest", "World map", "Missions and tools", "0 XP", "0 day streak",
  "0 freeze days", "Mission: Locked". All of it is generic.
- **Five-second test** (practice-sample--390): brand, a 4-line lede, tabs, the session card and the check-up button
  come first. The problem appears at y≈1060 and line 1 at y≈1280.
- **Removal test:** about a third of the chrome could go.

## Findings
1. **Work and verdict are in separate cards under numbered onboarding badges** (`.step-no` 1/2/3). The flagged line is
   at y≈1080 and the coach at y≈1640 (1440); at 390 the gap is about 700px. Attach the verdict and the question to the
   flagged line; the core idea is spatial.
2. **Pills everywhere, at least six button looks**, and Check my work has the same weight as See an example.
   - Radii are 999, 16 and 10, plus about 13 hard-coded ones.
   - Status is said twice: the gutter ✓/○ plus a "Checks out" / "Not checked yet" pill on every line. Remove the pills.
3. **AI provenance competes with the math:** "From the AI coach, checked for answer giveaways" (src-ai), "Picture from
   the math checker" (pm-src), "Built-in hint", the PICTURE / HINT 1 tags, and "The problem as a picture." Remove them
   from the student view; keep the source in the teacher view. The AI hint (about 70 words) dwarfs the better built-in
   one.
4. **"Read … aloud" is the loudest element in every block** (a tinted teal pill, about 10 wordings). Make it one small
   speaker icon button, with the specific words in its aria-label.
5. **Generic gamification on the tree:** the rocket, 0 XP / 0 streak / 0 freeze, quest +50 XP, and "Mission: Locked" on
   6 of 11 regions. A first visit shows a row of zeros. If kept: one quiet line, "Next: Add and subtract integers."
6. **Entry points are duplicated:**
   - the session on Practice AND the tree;
   - the check-up as a tree card, an "(optional)" button on Practice, and the first screen (headed "Your skill tree",
     which is wrong);
   - "Show your teacher" in 3 places;
   - "How it works" / "For teachers" as full-width cards at the bottom of every screen.
   Removing the duplicates on Practice moves the problem about 400px up on a phone.
7. **A rainbow category template on the world map:** 11 hues with top borders, icon tiles and rings; tangled
   double-dashed roads. The region view is 15 tiny "Locked" cards and "Needs:" chips. At 390 it's 11 identical cards.
8. **Seams:**
   - the 700px header against full-bleed panels;
   - a green focus ring boxing the check-up heading on load;
   - the flagged line printed twice (the input plus a copy with the wavy underline);
   - in ES, a lone "?" wrapping after a dotted glossary word (practice-flagged--390-light-es--view).
9. **Containers four deep:** the drawer is a card, then a grey Locked panel, then skill cards, then a teal-top card,
   with "Locked" 3 times. The solved state has 3 stripe colours in 600px. The CSS has about 45 stripe borders and
   inset-4px shadows, and 55 box-shadows.
10. **Type and decoration:**
    - three faces (Nunito, Lexend, Atkinson);
    - the highlighter swipe on "Step";
    - tracked uppercase eyebrows;
    - clip-art (stars, plane, notebook);
    - Find-the-mistake lines in bordered boxes, not the graph-paper sheet.
11. **The brand is a user setting:** 5 accents; coral is close to the coral "Look again". Keep light/dark and text size;
    drop the accent choice. (Note: removing a feature needs care: the owner said to preserve functionality. Decide in
    the synthesis.)
12. **The Teacher app is a stock dashboard:**
    - three KPI cards;
    - royal-blue bars from another family;
    - a pill segmented filter;
    - 11 topic pills;
    - about 150 words of policy prose;
    - "No slip came up 3 or more times" repeated 6 times (show "—").

## Keep
- the graph-paper sheet (make it the whole page);
- the wavy underline (`.look-mark`);
- the pictures with "?";
- the Regents (1)–(4) numbering;
- the save code as a thing to write down;
- the dotted math words;
- "Ground work";
- the quiet five-step hint progress;
- the honest stances ("Nothing is ever taken away", "There are no grades here"), once, in How it works.

## Strings to rewrite
- **`lede`** → "One step per line. We stop at the first one that doesn't follow." / "Un paso por línea. Paramos en el
  primero que no sigue."
- **`ready-t` / `ready-b`** ("Ready when you are", a chatbot voice) → drop.
- **`look-t`** "Let's look at line {n} together" → name the slip: "Line {n}: look again at the sign." (EN and ES differ
  in tone today.)
- **Source labels:** remove `src-ai`, `src-ai-example`, `src-builtin`, `pm-src`, the PICTURE tag and "The problem as a
  picture." from the student view.
- **`qc-open-why`** → "A few cards to find where you start." / "Unas tarjetas para ver dónde empiezas."
- **`qc-done-none` + `qc-why-answers`** → "Start with: {skill}." / "Empieza con: {skill}."
- **"Check what I already know (optional)" + "A few quick cards. Skip it if you like."** → "Find where I start" / "Ver
  dónde empiezo".
- **The sample note** → "Sample with one planted slip.", plus a visible Clear button (not hidden under More).
- **The tree intro paragraphs and "Tap a region to climb it…"** → delete.
- **`speak-*`** → icon only, with aria-label "Read aloud: {what}".
- **"Nice work/reasoning/thinking"** (10 places) → drop the praise, keep the fact ("Line 3 is now right.").
- **`hud-xp-note`** → move to How it works.
- **The check-up's "Work it out on paper. Then type your answer here."** → "Type just the answer." / "Escribe solo la
  respuesta."
- **"Muéstraselo a tu maestra o maestro"** → "Tarjeta para tu docente"; EN: "Card for your teacher".
