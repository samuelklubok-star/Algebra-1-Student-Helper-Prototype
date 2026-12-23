# Messy work: how the engine reads right work written the way students write it

Written by `node test/messy.js --write` (`npm test` runs `node test/messy.js` and fails while this file is out of date).

The engine decides every line by exact math, but real work on paper is not typed like a textbook. This page measures
how often it gets in the way of **right** work. Every bank problem whose lines are math (Solve, Simplify, Factor,
Evaluate, systems, literal equations) and whose worked solution the engine finishes (999 problems) is
written again in each way below. Only the writing changes; the math stays right. So every flag counted here is a
false flag, and every line it can't read is one a student would be asked to write again.

No student work is used: every line is made from the bank's own worked solutions. A teacher-written set of real
work is still the better test (`test/real/`), and the rates there may differ.

## The ways it reads (required: no false flags, nothing unread)

| Way | Problems | Lines | Flagged as a slip | Can't read | Not finished |
|---|---|---|---|---|---|
| no spaces around signs: "2x+3=11" | 999 | 2542 | 0 (0.0%) | 0 (0.0%) | 0 |
| extra spaces | 999 | 2542 | 0 (0.0%) | 0 (0.0%) | 0 |
| a capital letter for the variable | 999 | 2542 | 0 (0.0%) | 0 (0.0%) | 0 |
| a long minus sign (−) for every minus | 999 | 2542 | 0 (0.0%) | 0 (0.0%) | 0 |
| step numbers in front: "1) ", "2) " | 999 | 2542 | 0 (0.0%) | 0 (0.0%) | 0 |
| "Step 1: " in front | 999 | 2542 | 0 (0.0%) | 0 (0.0%) | 0 |
| a bullet in front: "• " | 999 | 2542 | 0 (0.0%) | 0 (0.0%) | 0 |
| a line of words before each step: "simplify both sides" | 999 | 5084 | 0 (0.0%) | 0 (0.0%) | 0 |
| the operation written under both sides between steps: "/2 /2" | 838 | 3924 | 0 (0.0%) | 0 (0.0%) | 0 |
| a note in parentheses after each step: "(simplify)" | 999 | 2542 | 0 (0.0%) | 0 (0.0%) | 0 |
| a note in words after each step: "  simplify both sides" | 999 | 2542 | 0 (0.0%) | 0 (0.0%) | 0 |
| "is the answer" after the last line | 387 | 1209 | 0 (0.0%) | 0 (0.0%) | 0 |
| "<-- answer" after the last line | 999 | 2542 | 0 (0.0%) | 0 (0.0%) | 0 |
| a unit after the last line: "units" | 289 | 884 | 0 (0.0%) | 0 (0.0%) | 0 |
| a check mark after the last line: " ✓" | 999 | 2542 | 0 (0.0%) | 0 (0.0%) | 0 |
| "!" after the last line | 984 | 2518 | 0 (0.0%) | 0 (0.0%) | 0 |
| "so " in front of the last line | 999 | 2542 | 0 (0.0%) | 0 (0.0%) | 0 |
| two steps on one line joined by an arrow: "a → b" (not on a story, where line 1 is the equation, or a system, where a dropped step can hold a value) | 93 | 131 | 0 (0.0%) | 0 (0.0%) | 0 |

Total: 44254 lines, 0 flagged as a slip (0.0%), 0 it can't read (0.0%).

How each way looks, on the first problem it applies to:

- **no spaces around signs: "2x+3=11"** (Solve 2(x + 3) = 14): `2x+6=14`, `2x=8`, `x=4`
- **extra spaces** (Solve 2(x + 3) = 14): `  2x   +   6   =   14  `, `  2x   =   8  `, `  x   =   4  `
- **a capital letter for the variable** (Solve 2(x + 3) = 14): `2x + 6 = 14`, `2x = 8`, `X = 4`
- **a long minus sign (−) for every minus** (Solve 2(x + 3) = 14): `2x + 6 = 14`, `2x = 8`, `x = 4`
- **step numbers in front: "1) ", "2) "** (Solve 2(x + 3) = 14): `1) 2x + 6 = 14`, `2) 2x = 8`, `3) x = 4`
- **"Step 1: " in front** (Solve 2(x + 3) = 14): `Step 1: 2x + 6 = 14`, `Step 2: 2x = 8`, `Step 3: x = 4`
- **a bullet in front: "• "** (Solve 2(x + 3) = 14): `• 2x + 6 = 14`, `• 2x = 8`, `• x = 4`
- **a line of words before each step: "simplify both sides"** (Solve 2(x + 3) = 14): `simplify both sides`, `2x + 6 = 14`, `simplify both sides`, `2x = 8`, `simplify both sides`, `x = 4`
- **the operation written under both sides between steps: "/2 /2"** (Solve 2(x + 3) = 14): `2x + 6 = 14`, `/2 /2`, `2x = 8`, `/2 /2`, `x = 4`
- **a note in parentheses after each step: "(simplify)"** (Solve 2(x + 3) = 14): `2x + 6 = 14 (simplify)`, `2x = 8 (simplify)`, `x = 4 (simplify)`
- **a note in words after each step: "  simplify both sides"** (Solve 2(x + 3) = 14): `2x + 6 = 14  simplify both sides`, `2x = 8  simplify both sides`, `x = 4  simplify both sides`
- **"is the answer" after the last line** (Solve 2(x + 3) = 14): `2x + 6 = 14`, `2x = 8`, `x = 4 is the answer`
- **"<-- answer" after the last line** (Solve 2(x + 3) = 14): `2x + 6 = 14`, `2x = 8`, `x = 4  <-- answer`
- **a unit after the last line: "units"** (Solve 2(x + 3) = 14): `2x + 6 = 14`, `2x = 8`, `x = 4 units`
- **a check mark after the last line: " ✓"** (Solve 2(x + 3) = 14): `2x + 6 = 14`, `2x = 8`, `x = 4 ✓`
- **"!" after the last line** (Solve 2(x + 3) = 14): `2x + 6 = 14`, `2x = 8`, `x = 4!`
- **"so " in front of the last line** (Solve 2(x + 3) = 14): `2x + 6 = 14`, `2x = 8`, `so x = 4`
- **two steps on one line joined by an arrow: "a → b" (not on a story, where line 1 is the equation, or a system, where a dropped step can hold a value)** (Solve 2(x + 3) = 14): `2x + 6 = 14 → 2x = 8`, `x = 4`

## Slips stay flagged

Each bank problem's planted sample (a slip on a known line) was written again in each way above that keeps one step
per line: 13711 messy samples, 0 with the slip no longer flagged on its line. Cleaning never hides a slip.

## Not read yet (measured, not required)

| Way | Problems | Lines | Flagged as a slip | Can't read | Not finished |
|---|---|---|---|---|---|
| "equals" in words for "=" | 325 | 1075 | 0 (0.0%) | 325 (30.2%) | 325 |
| the step named after a bar: "2x = 8 | −3" | 838 | 2381 | 0 (0.0%) | 379 (15.9%) | 379 |

- **"equals" in words for "="** (Solve 2(x + 3) = 14): `2x + 6 = 14`, `2x = 8`, `x equals 4`
- **the step named after a bar: "2x = 8 | −3"** (Solve 2(x + 3) = 14): `2x + 6 = 14 | /2`, `2x = 8 | /2`, `x = 4`

## Also not read yet

- A rounded decimal the problem didn't ask for (`x = 3.33` for 3x = 10) is flagged; the exact answer, or rounding the
  problem asks for, is read. `≈` is not read.
- A line that turns an answer down (`x = 3 (extraneous)`, `x = 4 is not the answer`) keeps its words on purpose and is
  not read, so a rejected answer is never taken as the student's answer.
- Math written in words (`x is four`, `x squared`) is not read.
