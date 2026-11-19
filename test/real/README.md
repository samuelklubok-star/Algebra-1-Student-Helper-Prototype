# Real-work test set

The engine's own test cases were written alongside the engine, so they show it does what it was designed to do. This folder checks it against **real student work marked by a teacher**: for each piece of work, does the engine find the same first wrong line, and does it name the same kind of mistake?

- `work/` holds one JSON file per piece of student work.
- `run.js` compares the engine with the teacher and writes [`REPORT.md`](REPORT.md), with every disagreement listed. It runs as part of `npm test`, so CI runs it too.
- `selftest.js` checks that the format checker itself works.

The five `work/example-*.json` files are **made up** so the runner works today. Delete them (or keep them with `"made_up": true`) once real entries arrive.

## Privacy rules (read before adding anything)

Only anonymized work goes here. This folder is in a Git repository, and anything committed stays in its history.

- **No names, initials, student IDs, class periods, school names, teacher names, or dates.** Not in the file name, not in the lines, not in the note.
- **No photos or scans.** Type the work instead.
- **File names are just numbers**, like `0001.json`, `0002.json`. Don't encode anything about the student in them.
- **Collect work only as your school or district allows.** In New York that means following Education Law 2-d and the district's data-privacy rules; get the teacher's and school's OK before anything leaves the classroom.
- The runner rejects any field that isn't listed below, so a stray `"student"` or `"school"` field fails the run instead of being saved.

## Format

```json
{
  "format": 1,
  "made_up": false,
  "problem": "Solve 2(x + 3) = 14",
  "lines": ["2x + 3 = 14", "2x = 11", "x = 5.5"],
  "teacher": {
    "first_wrong_line": 1,
    "mistake": "distribute-partial",
    "note": "The 2 only multiplied the x."
  }
}
```

| Field | Required | What to put |
| --- | --- | --- |
| `format` | yes | Always `1`. |
| `made_up` | yes | `false` for real student work, `true` for invented examples. The report shows both counts. |
| `problem` | yes | The problem as given, in words the page reads: Solve, Simplify, Factor, Evaluate, a system ("Solve the system: … and …"), function notation, a data list or a graph problem. A single equation has one letter ("Solve x + y = 3" is not read; a system is). The run says so when the engine can't read the problem. |
| `lines` | yes | The student's lines **exactly as written**, mistakes included, one line per item, top to bottom. Leave out crossed-out work. Type math the way the page accepts it: `x^2` for x², `<=` or `≤`, `sqrt(5)`. If you can't tell what a symbol is, type your best reading and say so in the note. |
| `teacher.first_wrong_line` | yes | The number of the first line the teacher marks as wrong, counting from **1**. `null` if every line is correct. |
| `teacher.mistake` | no | The kind of mistake on that line, as an id from the list below. `null` or leave it out if the teacher didn't say or the line is correct. |
| `teacher.note` | no | A short comment in the teacher's words. No names or other personal details. |

### Mistake ids

Any id from the mistake catalog in `src/problems.js` (81 today). This prints each id with its label:

```bash
node -e 'require("./src/problems.js").mistakes.forEach(m => console.log(m.id, "-", m.label))'
```

The most common ones: `distribute-partial`, `distribute-negative`, `move-term-sign`, `divide-one-term`,
`inverse-operation`, `sign-slip`, `arithmetic`, `combine-unlike`, `inequality-flip`, `factoring`, `zero-product`.

If none fits, use `other` and describe the mistake in the note.

## Reading the report

- **Same first wrong line**: the engine flagged the same line as the teacher, or both said every line is correct.
- **Same mistake type**: counted only when the line matched and the teacher named a mistake.
- **Engine couldn't read a line**: the engine stopped at a line it couldn't read, which always counts as a disagreement. These usually point to a typing convention (like `x2` for x²) rather than a math bug.

A disagreement isn't automatically an engine bug. Sometimes the teacher marks something the engine treats as allowed (a true side calculation the student didn't use), and sometimes the engine catches something the teacher missed. Each one is worth a look; the ones that are engine bugs should become new cases in `test/cases.js`.

## Running it

```bash
node test/real/run.js     # or just: npm test
```

The run fails only if a file isn't in the format. Disagreements never fail the run.
