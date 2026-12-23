# Hosting the app for a school trial

Two setups. Start with the first; the second needs the school's approval of a server that keeps class totals
([`privacy/privacy-review.md`](privacy/privacy-review.md)).

## 1. No server (the spring start)

What is hosted: the folder `dist/school/`, as `npm run build` writes it. It holds the student page in school mode
(`index.html`: no AI coach, no photo reader, no teacher view), `math.js` and the font files. The page loads nothing from
any other host, sends nothing anywhere and stores nothing.

1. **Pick a static host** that serves a folder over HTTPS: Netlify, Cloudflare Pages or GitHub Pages (from a repository
   or branch that holds only this folder: never this whole repository, which holds the teacher's copy). A free plan is
   enough for one class. Check the host's current terms and what its own logs keep.
2. **Upload the folder** as it is. The class's address is the folder's address, for example
   `https://<your-site>/`. Every teacher link adds to it: `https://<your-site>/?skill=lin-distribute`.
3. **A custom domain is optional.** School web filters often block a brand-new domain as "uncategorized"; the host's
   own address may pass, or may not. Either way, test before day 1.
4. **Test on the school's own devices** before day 1: the class's address on a school Chromebook on school Wi-Fi, and
   on a phone on mobile data. Open a teacher link, check a line, press "Show your teacher". If the filter blocks the
   address, the school's tech contact can allow it.
5. **The teacher's copy** is `dist/school-teacher.html`: one file, needs no network, shows answers. Give it to the
   teacher directly (a USB stick, or a file shared with her alone). It is never uploaded and never in a shared folder.
6. **Updating:** run `npm run build`, then upload the folder again. Keep the folder you uploaded last (a zip) to go
   back to. During the trial, change it only to fix a problem the teacher reports, so the class sees one app.

## 2. With class totals (after approval)

What is hosted: the Node server (`server/index.js`), which sends the same pages (fonts and math.js from itself, `/math.js`
and `/fonts/…`), the teacher dashboard at `/teacher` and the class totals at `/api/class`. The totals are one JSON file.

1. **A host that runs one Node process with a disk that survives a restart** (a "persistent disk" or "volume"). Run
   exactly one copy: two would each keep their own file. A free plan that sleeps or has no disk loses every class code
   and total on each restart. Check the host's current prices; the trial's review estimated a few dollars a month.
2. **Start command:** `npm ci --omit=dev && node server/index.js` (`dist/` is committed, so nothing is built on the
   host). Node 20 or newer (Node 18 is out of support).
3. **Settings** (environment variables):

   | Variable | Value | Why |
   | --- | --- | --- |
   | `HOST` | `0.0.0.0` | students reach it (the default answers only on the host itself) |
   | `SCHOOL_MODE` | `on` | no AI coach, no photo reader, no teacher view on the student page |
   | `CLASS_DATA_FILE` | a path on the persistent disk, like `/data/classes.json` | the totals survive a restart |
   | `COACH_TRUST_PROXY` | `1`, only behind the host's own proxy | each student's address is the one the proxy saw (rate limits) |
   | `ANTHROPIC_API_KEY` | leave it out | the coach stays off |
   | `COACH_RATE_LIMIT` | only with the coach on; `30` when left out | coach requests per 5 minutes for one class at one internet address (see below) |
   | `COACH_ADDRESS_LIMIT` | only with the coach on; five times `COACH_RATE_LIMIT` when left out (150) | coach requests per 5 minutes for one internet address, all its classes together |

   **The coach's limit and a whole class.** A school usually reaches the internet from one address, so a class counts
   together: with a class code on, every class has its own `COACH_RATE_LIMIT`, and classes of the same school no longer
   use up each other's. Pages with no class code share one count per address. The default, 30 requests in 5 minutes,
   is about one hint per student for a class of 30, and it is kept low on purpose: the limit is what caps the cost.
   Past it the page says to wait a minute and shows the checker's own hints, so no one is stuck. If you turn the coach
   on for classes, `COACH_RATE_LIMIT=120` gives each student of a class of 30 about four hints in 5 minutes; the most
   it can cost goes up in the same step. A made-up class code does not get a count of its own.

4. **HTTPS** comes from the host (its own address or a custom domain).
5. **Make the class code** in the Teacher app at `/teacher`, keep the class code and the teacher key (the teacher signs
   in with them; the key can't be shown again), then **set `CLASS_MAX=1` and restart**, so no one else can make a class on
   this server (a new class then answers `503 class_limit`).
6. **The host's logs:** the app logs no address and no class code, but the host's proxy usually logs each request's
   address and full URL (with `?class=…`). Turn its access logs off or keep them short, and name them in the
   data-privacy agreement.
7. **Watch it:** a free uptime check on `/api/coach/status` (it answers `{"ok":true,…}`).
8. **Updating:** deploy one tagged commit and keep it for the trial; the host's "previous deploy" goes back. The totals
   file's format does not change between commits.

## What a class of 30 needs

- **The page:** about 3.4 MB, about 1.1 MB as sent gzipped; a slow phone needs about 7 to 13 seconds the first time.
  With the server, the page has an ETag, so a phone that has it asks and gets "not changed" instead of the page again.
  A static host does the same on its own.
- **Older browsers:** a browser too old for the page says so in plain words; it never shows a blank page.
- **Progress:** the page keeps nothing. A reload starts over; the student's save code brings back finished skills.
