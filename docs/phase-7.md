# Phase 7 — Post-user-testing iteration (Demo Day)

Design: `docs/superpowers/specs/2026-11-30-user-testing-iteration-design.md`.

Two classmates tested Crossover and raised four problems:

- the start page needed too much writing;
- "Build a new deck" showed the same people again;
- matches did not feel related to their interests;
- nothing pointed them anywhere after the last card.

This phase fixes all four for a Demo Day audience of mostly undecided MIS students.

## What changed

- **Structured start page.** The free-text box is replaced by five short sections:
  1. Major (type any, with suggestions from the roster)
  2. Where are you headed? (career path chips, with **"Not sure yet, exploring"** shown first as a large card)
  3. Problems or industries (optional chips)
  4. Outside of class (hobby chips plus an "Other" entry)
  5. A little more (optional): school and one line about you, with dictation. Name and study year are not collected (privacy audit); the server also drops them if an older client sends them.

  Above the form, a strip reads **"Answer a few questions → Swipe right on people → Message them"**. **Build** stays disabled until a major, at least one path and at least one hobby are chosen. Answers are saved in the session, so a failed build or a refresh never loses them. The quota chip and the public-history disclosure are unchanged.
- **Build API.** `POST /api/crossover/deck` accepts a structured `answers` object. The server composes a readable `input_text` from it for history, grounding and the insufficient-input path. Text-only requests still work. `GET /api/crossover/options` serves the start-page choices. Every profile now includes `career_path`. The OpenAPI spec and the generated clients/Zod are regenerated and committed.
- **Roster: 150 fictional people** (was 60). All 60 existing rows are unchanged, and the 90 new rows arrive through the existing startup top-up. There is no schema change.
  - Each person's career path is a code lookup keyed by first name + school + major, not a database column.
- **Matching: the app shortlists, the AI picks and writes.** A deterministic score picks a shortlist of 30. Only that shortlist goes to the AI, which still chooses the 10 cards and the wildcard and writes `why_connect` and the icebreakers.
  - The prompt now ranks shared/related major first, then shared hobbies, then career fit.
  - The "≥3 other majors / ≥4 other schools" quotas are removed from the prompt and from `validate.ts`.
  - A match outside the shortlist fails validation and is retried once.
- **Fresh decks.** A new deck never repeats anyone the visitor already swiped on (rules below).
- **Cards.** Each card shows the person's career path with a one-line description of what that path involves. The text is static, not AI-written.
- **First-card hint.** "Swipe right to connect, left to pass" appears above the first card and disappears after the first swipe. It is remembered per browser (`crossover.swipeHint.v1`, with `localStorage` wrapped in try/catch).
- **End of deck.** With at least one connection, the primary button is **"Message your connections (N)"** and leads to `/connections`. A shorter "New deck (n of 5 left)" button becomes secondary. With 0 connections, the old layout stays.

## Matching weights (`artifacts/api-server/src/lib/matchmaking/shortlist.ts`)

| Signal | Points |
| --- | --- |
| Same major (normalized, so "Management Information Systems" = "MIS"; for matching only, `canonicalMajor` in `vocab.ts` also folds "Information Systems", "Info Systems", "Computer/Business Information Systems", "CIS" and "M.I.S." into MIS) | 40 |
| Related major (shares a group in `MAJOR_GROUPS`, `vocab.ts`) | 20 |
| Each shared hobby (counted up to 3) | 10 each, max 30 |
| Profile's career path is one the visitor picked ("exploring" never scores) | 25 |
| Each picked industry whose keywords appear in the profile's goals/headline/ask-me-about (whole words, up to 2) | 5 each, max 10 |

- **Shortlist size: 30 in total** = the top 26 by score (ties broken by ID) + 4 wildcard slots.
- **Wildcard slots.** The 4 unrelated-major profiles with the most shared hobbies fill the last 4 places, so the AI always has a real wildcard to choose from.
- **"Not sure yet, exploring" visitors.** The main picks are capped at 4 per career path, so the shortlist spans at least 5 paths when the roster allows. If the cap leaves the list short, it is topped up from the skipped profiles in ranked order. The prompt asks for at least 4 different paths in the deck, and for each `why_connect` to say what that path involves.

## Freshness rules (`artifacts/api-server/src/lib/matchmaking/service.ts`)

1. Candidates are everyone **minus every profile this session has swiped on in any deck**, whether passed or connected.
2. If fewer than 30 candidates remain, **passed** (left-swiped) people come back, but only to fill the slots the unseen people leave: every unseen person is shortlisted first, then passed people fill the rest (and any wildcard slots unseen people could not fill). **Connected** people (right swipe or Super) never return.
3. If fewer than 10 candidates remain even then, the build stops with a friendly 422 ("You've met everyone in the sample roster for now…"). This happens **before** any quota reservation or AI call, and the answers are kept.

## Roster counts (`artifacts/api-server/src/lib/sample-profiles.ts`)

- **150 people**, 62 schools and 51 major strings. The 60 original rows are first and unchanged, so a database seeded with them keeps IDs 1–60.
- **Deep MIS cluster:** 17 people (14 listed as "MIS", 3 as "Management Information Systems"). Their career paths are:
  - ERP/CRM ×3
  - product ×2
  - business analyst ×2
  - consulting ×2
  - data & analytics ×2
  - cybersecurity ×2
  - IT project management ×2
  - UX ×1
  - sales engineering ×1
- **Neighboring majors:** Computer Science, Information Science, Data Science, Business, Accounting and Finance have 6 each.
  - Nursing, Marketing, Psychology, Mechanical Engineering and Communications have 5 each.
  - Biology has 4.
  - Rare majors have 1–2.
- **Two "was undecided" stories** (Marcus and Leah, both MIS).
- **Hobbies:** a 43-item vocabulary shared by the start page and the roster. Every person has 3 hobbies, all from that vocabulary, and each hobby is shared by 3–21 people.
- **Career paths:** 19 of the 20 path options are used on the roster. "Exploring" is a visitor stance, not a roster tag. Counts:
  - research 16
  - healthcare 15
  - public service 15
  - engineering 13
  - marketing 11
  - design 10
  - finance 10
  - UX 10
  - software 8
  - data & analytics 7
  - consulting 6
  - entrepreneurship 6
  - ERP/CRM 5
  - product 4
  - cybersecurity 4
  - business analyst 4
  - education 3
  - IT project management 2
  - sales engineering 1
- No profile contains contact details (`/@|https?:|www\.|\d{3}[\s.-]?\d{4}/` matches nothing).

## Verification (development, fixture providers only, 2026-11-30)

- **Environment:** local Node is v22.23.5 with pnpm 10.28.0. Replit runs Node 24 (`.replit` `nodejs-24`). Nothing here depends on the difference, but the real Node 24 run happens on Replit.

### Tests

- `pnpm run typecheck`: pass.
- `pnpm run build`: pass (Vite's usual >500 kB chunk warning only).
- Test phases and their PASS line counts:
  - `test:phase2` 13
  - `test:phase3` 7
  - `test:phase4` 5
  - `test:phase5` 4
  - `test:phase6` 12
  - `test:phase7` 27
- `artifacts/crossover/tests/answers.ts` and `tests/dictation.ts` (run with `tsx` from `artifacts/api-server`), and `TZ=America/Los_Angeles node artifacts/crossover/tests/streak.ts`: all pass.

### Browser check (Playwright Chromium, 375×812, deviceScaleFactor 1, production build served with `/api` routed to the API)

- **Start page:**
  - All five numbered sections and the how-it-works strip render.
  - The chips wrap (career 13 rows, industries 5, hobbies 18). The rightmost chip edge is at 342 px, and every chip is at least 44 px tall.
  - `scrollWidth` stays 375 before and after making choices.
  - **Build** is disabled when the form is empty, with only a major, and with a major and a path. It is enabled once a hobby is added.
- **Deck:** there is no `ANTHROPIC_API_KEY` in this environment, so a valid fixture deck was written straight into the browser's session row in the **local** database only. The deck used 10 roster profiles: an undecided MIS visitor, the wildcard sixth and two 35-word `why_connect` sentences. Nothing from that fixture is committed.
  - Every card shows its career path line, and the interests row always stays inside the card (480 px; 440 px when the wildcard tip sits above it).
  - The first-card hint shows above card 1 and is gone after one real drag swipe. Its `localStorage` key is set.
  - The celebration dialog shows for right swipes scoring 75 or more.
  - Deck complete with 3 connections: **"Message your connections (3)"** is the full-width primary button. "New deck (5 of 5 left)" and Undo sit on one row with no clipped text. `scrollWidth` is 375. The primary button opens `/connections` with 3 cards.
  - There were no console errors or page errors.
- **Card clipping (found, then fixed):** the first check found that on dense cards the fixed-height card squeezed the career-path line and "Heading toward" text, cutting them partway through a line (Kai, the wildcard: 0.8 of 3 path lines, 0.6 of 2 goal lines; Maya: 0.7 and 0.5; Kayla, whose school/major/year chips wrap to three rows: 1.7 and 1.1). Cause: line-clamped paragraphs were allowed to shrink in the flex column.
  - Fix: every block keeps its size (`shrink-0`); the headline and career-path description are clamped to 2 lines and "Heading toward" to 2. "Why connect" is the only block that gives up space: it shows up to 4 whole lines, dropping whole lines (never part of one) when the card is full, and ends in an ellipsis. The full text stays in the DOM for screen readers.
  - The wildcard tip is clamped to 2 lines and the wildcard's card is 440 px, so the action buttons stay on a 375×812 screen for the wildcard too (before, they sat at 874 px, below the fold).
  - Re-shot all 10 fixture cards: every text block shows exactly its whole-line count (for example Maya: path 2/2, why 3 of 4, goals 2/2; Kai: path 2/2, why 2, goals 2/2; Kayla: path 2/2, why 2/2, goals 2/2), the card never overflows, the pass/connect buttons end at or above 812 px, and `scrollWidth` is 375.
  - Known edge: if the AI puts the wildcard first, the first-card hint and the tip both show, and the buttons sit about 35 px below the fold until the first swipe.

### Replit dry run

The dry run used a fresh `git clone` of this branch and Replit's own commands in order:

1. **Install.** `pnpm install --frozen-lockfile` passed ("Lockfile is up to date"), and `git status` stayed clean, so `pnpm-lock.yaml` did not change.
2. **Simulated existing database.** A **separate** local database (`crossover_dryrun`) had the schema pushed and then **only the original 60 profiles** inserted, taken from the roster file as it was before this phase. Those 60 rows are byte-identical to the first 60 of the new roster. One sample usage row was added as well.
3. **Schema push.** `pnpm --filter @workspace/db run push` reported "No changes detected".
4. **Builds.** `NODE_ENV=production pnpm --filter @workspace/api-server run build` and `PORT=22401 BASE_PATH=/ pnpm --filter @workspace/crossover run build` both passed, and `artifacts/crossover/dist/public` exists.
5. **First production start.** `PORT=8080 NODE_ENV=production node --enable-source-maps artifacts/api-server/dist/index.mjs` logged `Added fictional sample profiles, added: 90`.
   - `/api/healthz`: 200 `{"status":"ok"}`.
   - `/api/crossover/options`: 200, with 20 career paths, 12 industries, 43 hobbies and 51 majors.
   - `/api/crossover/profiles`: 200, with 150 profiles, each carrying a `career_path`.
   - The database held 150 rows and 150 distinct name+school+major keys. IDs 1–60 were unchanged.
6. **Restart.** The second start logged no top-up and still had 150 profiles. `/api/healthz` returned 200.
7. **Generated files.** `git status` in the clone was clean after every step. The generated API folders are committed (50 files), and re-running `pnpm --filter @workspace/api-spec run codegen` produced no diff.

### Not verified here

These need a real deploy and a real key:

- a live AI build with real Claude output;
- that real `why_connect` lengths fit the cards;
- the Node 24 runtime;
- Replit's Publish schema step.

Do these with the checklist below.

## After you publish on Replit

1. In Replit, pull/merge this branch. Post-merge runs `pnpm install --frozen-lockfile` and `pnpm --filter db push` on its own.
2. Click **Publish** and wait for the health check to pass. The deployment log should show `Added fictional sample profiles` with `added: 90` on the first start only.
3. Open the live URL on a phone.
4. Build a deck as an undecided MIS student:
   - major **MIS**;
   - **Not sure yet, exploring**;
   - three hobbies such as Gym, Gaming and Cooking.

   Check the following:
   - several cards share MIS or a related major and your hobbies;
   - the cards span several career paths, each with its path line;
   - the hint shows on the first card and goes away after one swipe;
   - text is not cut off partway through a line on dense cards, and the pass/connect buttons are visible without scrolling, including on the wildcard card (see the clipping notes above);
   - pressing Enter in the major or any text field does not build a deck (only the Build button does).
5. Finish that deck, then tap **Build a new deck** and build a second one. Confirm that nobody from the first deck appears again.
6. Finish a deck with at least one right swipe and tap **"Message your connections (N)"**. You should land on Connections with your drafts.

```sh
pnpm run typecheck
pnpm --filter @workspace/api-server run test:phase7
pnpm --filter @workspace/api-server exec tsx ../crossover/tests/answers.ts
```

The client tests import extensionless TypeScript, so they need `tsx`. It is installed in `artifacts/api-server`, not at the repo root, so `node --import tsx artifacts/crossover/tests/answers.ts` fails from the root with `Cannot find package 'tsx'`. Use the `pnpm … exec tsx` form above, or run `npx tsx ../crossover/tests/answers.ts` from `artifacts/api-server`.

