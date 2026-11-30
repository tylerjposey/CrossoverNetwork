# Post-User-Testing Iteration Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the free-text start page with structured questions, match on shared/related major and hobbies via an app-side shortlist the AI ranks, never repeat swiped people, grow the roster to ~150 with a deep MIS cluster, and point finished decks at Connections.

**Architecture:** A server-owned vocabulary (`vocab.ts`) defines career paths, industries, hobbies and related-major groups; it is served to the client by a new `GET /crossover/options`. Deck builds accept a structured `answers` object, compose a readable `input_text` from it (history, grounding, logging), score every unseen profile deterministically (`shortlist.ts`), and send only ~30 candidates to the existing AI call, whose output is validated against that shortlist.

**Tech Stack:** pnpm workspaces, Node 24, TypeScript 5.9, Express 5, PostgreSQL + Drizzle, Zod v4, Orval codegen from `lib/api-spec/openapi.yaml`, React + Vite + TanStack Query + Tailwind, tests run with `tsx` + `node:assert`.

**Spec:** `docs/superpowers/specs/2026-11-30-user-testing-iteration-design.md`

## Global Constraints

- No accounts; anonymous sessions only. Quotas unchanged: 5/hour per visitor, 200/day global (`config.ts`).
- Startup seeds data, not schema. **No DB schema change.** Existing profile rows, IDs, swipes and snapshots are never modified.
- Tests use fixture providers only; no paid AI calls. All of `test:phase2`…`test:phase6` keep passing (update assertions that hard-code roster size 60).
- Public history must never expose session IDs or unredacted emails/phones/URLs; simulated replies stay labeled as AI-written from fictional profiles.
- Sample profiles contain no contact details (`/@|https?:|www\.|\d{3}[\s.-]?\d{4}/` must not match).
- Mobile-first: no horizontal overflow at 375×812.
- `localStorage` access always wrapped in try/catch; page works without it.
- **Must run on Replit unchanged** (see `.replit`, `artifacts/*/.replit-artifact/artifact.toml`, `scripts/post-merge.sh`):
  - No new npm dependencies. Replit's post-merge runs `pnpm install --frozen-lockfile`, so `pnpm-lock.yaml` must not change (or must be committed if it truly must).
  - Commit the regenerated `lib/api-zod/src/generated` and `lib/api-client-react/src/generated`; Replit never runs codegen.
  - No DB schema change: post-merge runs `pnpm --filter db push` and Publish manages production schema; new roster rows arrive through the existing startup top-up seeding.
  - Don't change ports, artifact paths, `.replit`, the `/api/healthz` health check or the production run command (`node --enable-source-maps artifacts/api-server/dist/index.mjs`). New API routes live under `/api`.
  - The API is an esbuild bundle: only static imports of workspace files, no runtime file reads, no `tsx` at runtime.
  - Secrets stay as they are on Replit (`DATABASE_URL`, `SESSION_SECRET`, `ANTHROPIC_API_KEY`); nothing new is required.
  - The local PostgreSQL used for testing in Task 0 is sandbox-only and never committed.
- Exact copy: career option **"Not sure yet, exploring"** (id `exploring`); end-of-deck primary button **"Message your connections (N)"**; first-card hint **"Swipe right to connect, left to pass"**; how-it-works strip **"Answer a few questions → Swipe right on people → Message them"**.

## Review Focus

1. **Typed major not in the list** ("Management Information Systems", "info systems", "mis") must match MIS people as same-major. → Task 4 test `normalizes typed majors`.
2. **Roster running out:** a session that has swiped nearly everyone still gets a full deck from passed people, never from connections; if even that can't fill 10, a friendly error before any quota is spent. → Task 5 tests `refills from passed people` and `roster exhausted spends no quota`.
3. **Returning visitor from before this release** (session has `input_text`, no `answers`): text-only builds still work and the form pre-fills "about". → Task 5 test `text-only build still works`; Task 6 test `answersFromState`.
4. **Messy "other" hobbies** (duplicates in different case, 200-char strings, more than 8) are deduped case-insensitively, trimmed, capped at 40 chars and 8 items. → Task 6 test `addOther caps and dedupes`; Task 5 Zod limits.
5. **AI returns someone outside the shortlist** (a seen or unsent ID) → output rejected and retried once, never shown. → Task 5 test `rejects match outside shortlist`.

---

## File Structure

| File | Responsibility |
|---|---|
| `artifacts/api-server/src/lib/vocab.ts` (new) | Career paths (id, label, description), industries (id, label, keywords), hobbies, related-major groups, `relatedMajors()` |
| `artifacts/api-server/src/lib/sample-profiles.ts` | Roster (~150) + `careerPathOf()` |
| `artifacts/api-server/src/lib/matchmaking/answers.ts` (new) | `composeInputText()`, `answersFromText()` |
| `artifacts/api-server/src/lib/matchmaking/shortlist.ts` (new) | Pure scoring + shortlist selection |
| `artifacts/api-server/src/lib/matchmaking/service.ts`, `prompt.ts`, `validate.ts`, `store.ts` | Build flow wiring, new prompt, diversity rules removed, seen-profile query |
| `artifacts/api-server/src/routes/crossover.ts`, `crossover-ai.ts` | `GET /crossover/options`; `career_path` on profiles |
| `lib/api-spec/openapi.yaml` | Contract changes (then codegen) |
| `artifacts/api-server/tests/fixture-deck.ts` (new) | Test helper: builds a valid fixture deck from the profiles sent in a request |
| `artifacts/api-server/tests/phase7.ts` (new) | Vocab, roster, shortlist and build-flow tests |
| `artifacts/crossover/src/lib/answers.ts` (new) | Client answer helpers |
| `artifacts/crossover/src/components/crossover/onboarding.tsx` | Rewritten as structured questions |
| `artifacts/crossover/src/components/crossover/chips.tsx` (new) | Multi-select chip group |
| `match-card.tsx`, `swipe-deck.tsx`, `build-loading.tsx`, `deck-complete.tsx`, `pages/home.tsx` | Path line, hint, loading copy, CTA, wiring |
| `artifacts/crossover/tests/answers.ts` (new) | Client helper tests |
| `docs/phase-7.md` (new), `replit.md` | Docs |

---

### Task 0: Baseline environment

**Files:** none committed.

- [ ] **Step 1:** `pnpm install` at repo root. Expected: completes without errors.
- [ ] **Step 2:** Get a local PostgreSQL. If `pg_ctl`/`postgres` is missing, `apt-get install -y postgresql`, start it, create a database and export `DATABASE_URL=postgres://…/crossover` and `SESSION_SECRET=dev-secret`.
- [ ] **Step 3:** `pnpm --filter @workspace/db run push` then run `test:phase2` … `test:phase6` and `pnpm run typecheck`. Expected: all PASS. Record any pre-existing failure before changing code; do not fix unrelated failures silently, report them.

---

### Task 1: Vocabulary

**Files:**
- Create: `artifacts/api-server/src/lib/vocab.ts`
- Create: `artifacts/api-server/tests/phase7.ts` (pure section first; DB sections added in Task 5)
- Modify: `artifacts/api-server/package.json` — add `"test:phase7": "tsx tests/phase7.ts"`

**Interfaces:**
- Produces:
  - `type CareerPathId = "consulting" | "business_analyst" | "product" | "data_analytics" | "cybersecurity" | "it_project_management" | "erp_crm" | "ux" | "sales_engineering" | "software" | "finance" | "marketing" | "healthcare" | "engineering" | "education" | "research" | "design" | "public_service" | "entrepreneurship" | "exploring"`
  - `CAREER_PATHS: readonly { id: CareerPathId; label: string; description: string }[]` — `exploring` has label exactly `"Not sure yet, exploring"`; every other description is one plain sentence ≤ 110 chars about what the work is like.
  - `INDUSTRIES: readonly { id: string; label: string; keywords: string[] }[]` — healthcare, climate, finance, education, sports, media & entertainment, retail, government, nonprofit, tech, manufacturing, travel & hospitality.
  - `HOBBIES: readonly string[]` — every hobby used by the existing 60 profiles plus new common ones (Gym, Running, Intramural sports, Faith community, Greek life, Entrepreneurship club, Travel, Music production, Soccer, Piano…), 38–45 total, Title Case, unique.
  - `MAJOR_GROUPS: readonly string[][]` and `relatedMajors(major: string): Set<string>` returning **normalized** majors (via `normalize` from `matchmaking/validate.ts`) sharing a group, excluding the major itself.

- [ ] **Step 1: Write failing tests** in `phase7.ts` (pure section, runs without DB):

```ts
assert.equal(CAREER_PATHS.find((p) => p.id === "exploring")!.label, "Not sure yet, exploring");
assert(CAREER_PATHS.every((p) => p.description.length > 0 && p.description.length <= 110));
assert(HOBBIES.length >= 38 && HOBBIES.length <= 45);
assert.equal(new Set(HOBBIES.map((h) => h.toLowerCase())).size, HOBBIES.length);
const mis = relatedMajors("Management Information Systems");
for (const m of ["computer science", "information science", "data science", "business", "accounting", "finance"]) assert(mis.has(normalize(m)), m);
assert(!mis.has("mis"));
assert(!relatedMajors("MIS").has(normalize("Marine Biology")));
console.log("PASS vocabulary");
```

- [ ] **Step 2:** `pnpm --filter @workspace/api-server run test:phase7` → FAIL (module not found).
- [ ] **Step 3:** Implement `vocab.ts` with the exports above. The MIS group must contain MIS, Computer Science, Information Science, Data Science, Business, Accounting, Finance, Cybersecurity, Statistics, Entrepreneurship, Economics. Add other groups (health, engineering, design/media, social science/policy, environment, education) covering every major in the roster.
- [ ] **Step 4:** Re-run → PASS.
- [ ] **Step 5:** Commit `feat: add matching vocabulary`.

---

### Task 2: Roster to ~150 with career paths

**Files:**
- Modify: `artifacts/api-server/src/lib/sample-profiles.ts`
- Modify: `artifacts/api-server/tests/phase5.ts:36,43`, `artifacts/api-server/tests/phase6.ts:51-52,59` — replace hard-coded `60` with `sampleProfiles.length` (phase6's "topped up" assertion becomes `sampleProfiles.length`; the `slice(0, 30)` original-rows check stays).
- Test: `artifacts/api-server/tests/phase7.ts`

**Interfaces:**
- Consumes: `CareerPathId`, `HOBBIES`, `relatedMajors`, `normalize`.
- Produces: `careerPathOf(p: { first_name: string; school: string; major: string }): CareerPathId` (throws for an unknown key). `sampleProfiles: NewProfile[]` keeps its shape and order: the existing 60 rows first, unchanged, then new rows appended.

- [ ] **Step 1: Write failing tests** (pure section):

```ts
const key = (p) => `${p.first_name}|${p.school}|${p.major}`;
assert(sampleProfiles.length >= 140 && sampleProfiles.length <= 160);
assert.equal(new Set(sampleProfiles.map(key)).size, sampleProfiles.length);
const misPeople = sampleProfiles.filter((p) => normalize(p.major) === "mis");
assert(misPeople.length >= 15 && misPeople.length <= 20);
const misPaths = new Set(misPeople.map(careerPathOf));
for (const id of ["business_analyst","consulting","product","data_analytics","cybersecurity","it_project_management","erp_crm","ux","sales_engineering"]) assert(misPaths.has(id), id);
for (const m of ["Computer Science","Information Science","Data Science","Business","Accounting","Finance"]) {
  const n = sampleProfiles.filter((p) => normalize(p.major) === normalize(m)).length; assert(n >= 5 && n <= 8, m);
}
assert(sampleProfiles.every((p) => p.interests.length >= 3 && p.interests.length <= 4 && p.interests.every((h) => HOBBIES.includes(h))));
const use = new Map(); sampleProfiles.forEach((p) => p.interests.forEach((h) => use.set(h, (use.get(h) ?? 0) + 1)));
assert(HOBBIES.every((h) => (use.get(h) ?? 0) >= 3));
assert(sampleProfiles.every((p) => CAREER_PATHS.some((c) => c.id === careerPathOf(p)) && careerPathOf(p) !== "exploring"));
assert(sampleProfiles.filter((p) => /undecided|wasn't sure|not sure/i.test(p.career_goals + p.ask_me_about)).length >= 2);
assert(sampleProfiles.every((p) => !/@|https?:|www\.|\d{3}[\s.-]?\d{4}/.test(JSON.stringify(p))));
console.log("PASS roster shape");
```

Note: existing rows with 3 interests are fine (3–4). Existing interests not in `HOBBIES` must be added to `HOBBIES` in Task 1, never edited on the row.

- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3:** Append ~90 fictional rows in the existing tuple style, with a 9th tuple element `CareerPathId` for new rows; give the original 60 their paths through a `ORIGINAL_PATHS: Record<string, CareerPathId>` keyed `first|school|major`. `careerPathOf` checks both. Major counts: MIS 15–20 (including 2–3 "was undecided" stories), the six neighbors 5–8 each, Marketing/Nursing/Psychology/Mechanical Engineering/Communications/Biology several each; rare majors stay at 1–2.
- [ ] **Step 4:** Run phase7 → PASS; run phase5 and phase6 → PASS.
- [ ] **Step 5:** Commit `feat: grow sample roster with MIS cluster and career paths`.

---

### Task 3: API contract and options endpoint

**Files:**
- Modify: `lib/api-spec/openapi.yaml`
- Modify: `artifacts/api-server/src/routes/crossover.ts` (profiles route + new options route)
- Regenerate: `pnpm --filter @workspace/api-spec run codegen`

**Interfaces:**
- Produces (OpenAPI → generated `@workspace/api-zod` and `@workspace/api-client-react`):
  - `CareerPathId` string enum (the 20 ids from Task 1).
  - `DeckAnswers` (additionalProperties false): `major` string 1–150 (required); `career_paths` array of `CareerPathId`, 1–6, required; `industries` array of string ≤60, 0–6, required; `hobbies` array of string 1–40 chars, 1–8, required; `first_name` string|null ≤100; `school` string|null ≤150; `year` string|null ≤100; `about` string|null ≤280.
  - `DeckInput`: `input_text` becomes optional (≤1000); add optional `answers: DeckAnswers`. Server requires at least one.
  - `VisitorState.answers`: `DeckAnswers | null`, required key.
  - `SampleProfile.career_path`: `CareerPathId`, required.
  - `GET /crossover/options` → `CrossoverOptions { career_paths: {id,label,description}[]; industries: {id,label}[]; hobbies: string[]; majors: string[] }` where `majors` is the distinct roster majors sorted, operationId `getCrossoverOptions`.
- Server: profiles route maps each row to `{ ...row, career_path: careerPathOf(row) }`; `DeckStore.state` returns `answers: session.answers ?? null` (validated with the generated Zod, null if invalid).

- [ ] **Step 1:** Add to `phase7.ts` (DB section scaffolding: isolated schema like `phase6.ts`) a test that `GetCrossoverOptionsResponse.parse(buildOptions(people))` succeeds and that `majors` includes `"MIS"`; export `buildOptions(people: Profile[]): CrossoverOptions` from `routes/crossover.ts` or a small `lib/options.ts`.
- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3:** Edit the spec, run codegen, implement `buildOptions` and the two route changes, add `answers` to `DeckStore.state`.
- [ ] **Step 4:** Run phase7 + `pnpm run typecheck` → PASS (fix frontend type errors only where the new required `career_path`/`answers` fields demand it).
- [ ] **Step 5:** Commit `feat: structured deck answers contract and options endpoint`.

---

### Task 4: Shortlist scoring

**Files:**
- Create: `artifacts/api-server/src/lib/matchmaking/shortlist.ts`
- Create: `artifacts/api-server/src/lib/matchmaking/answers.ts`
- Test: `artifacts/api-server/tests/phase7.ts` (pure section)

**Interfaces:**
- Consumes: vocab, `careerPathOf`, `normalize`, generated `DeckAnswers` type.
- Produces:
  - `scoreProfile(answers: DeckAnswers, p: Profile): number`
  - `shortlist(answers: DeckAnswers, candidates: Profile[], size = 30): Profile[]`
  - `composeInputText(a: DeckAnswers): string` (≤1000 chars)
  - `answersFromText(text: string): DeckAnswers` (best-effort, for legacy text-only builds)
- Constants (exported, tunable): `SAME_MAJOR = 40`, `RELATED_MAJOR = 20`, `PER_HOBBY = 10` (max 3 counted), `CAREER_MATCH = 25`, `PER_INDUSTRY = 5` (max 2 counted; keyword hit in `career_goals + headline + ask_me_about`, case-insensitive), `WILDCARD_SLOTS = 4`, `EXPLORING_PATH_CAP = 4`, `EXPLORING_MIN_PATHS = 5`.

Selection algorithm (not determined by the signature):
```
ranked = candidates sorted by score desc, then id asc
exploring = answers.career_paths includes "exploring"
main = take from ranked (excluding unrelated-major profiles reserved below) up to size - WILDCARD_SLOTS;
       if exploring: skip a profile when its path already has EXPLORING_PATH_CAP picks
wild = top WILDCARD_SLOTS remaining profiles whose major is neither same nor related, by hobby overlap then id
return [...main, ...wild] (≤ size; shorter if candidates are few)
```
When `exploring` is the only path, career match scores 0 for everyone.

- [ ] **Step 1: Write failing tests:**
  - `normalizes typed majors`: with answers major `"Management Information Systems"`, an MIS profile scores ≥ `SAME_MAJOR`; major `"computer science"` profile scores ≥ `RELATED_MAJOR` and < an otherwise identical MIS profile.
  - `hobbies and career count`: an MIS profile sharing 2 hobbies outranks an MIS profile sharing 0; a matching career path adds exactly `CAREER_MATCH`.
  - `exploring spans paths`: answers `{ major: "MIS", career_paths: ["exploring"], hobbies: ["Gaming","Cooking"], industries: [] }` over `sampleProfiles` (given synthetic ids) → shortlist has 30 entries, ≥ `EXPLORING_MIN_PATHS` distinct `careerPathOf` values among the non-wildcard entries, no path more than `EXPLORING_PATH_CAP` times, and ≥ 10 entries are MIS or related.
  - `wildcards included`: the last `WILDCARD_SLOTS` entries have majors neither same nor related.
  - `composeInputText`: contains `"MIS"`, every hobby, the label `"Not sure yet, exploring"`, the school when given; ≤1000 chars even with every field at max length; `hasUsefulInput(composeInputText(a))` is true for the minimal valid answers.
  - `answersFromText`: `"I study MIS at SJSU and enjoy cooking and bouldering"` → `major` normalizes to `"mis"`, hobbies include `"Cooking"`, `"Bouldering"`, `career_paths` `["exploring"]` when no path term appears.
- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3:** Implement both modules.
- [ ] **Step 4:** Run → PASS.
- [ ] **Step 5:** Commit `feat: deterministic match shortlist`.

---

### Task 5: Build flow wiring (answers, freshness, shortlist, prompt, validation)

**Files:**
- Modify: `artifacts/api-server/src/lib/matchmaking/service.ts` (`build`)
- Modify: `artifacts/api-server/src/lib/matchmaking/store.ts` — add `seenProfiles(sessionId): Promise<{ passed: Set<number>; connected: Set<number> }>` (all decks; `left` → passed, `right|super` → connected; a profile in both counts as connected)
- Modify: `artifacts/api-server/src/lib/matchmaking/prompt.ts` (`MATCHMAKER_SYSTEM`)
- Modify: `artifacts/api-server/src/lib/matchmaking/validate.ts` — delete the school and major diversity checks
- Create: `artifacts/api-server/tests/fixture-deck.ts` — `fixtureDeck(request: ProviderRequest, visitor: VisitorProfile): string` parses the `<profiles>` tag JSON from `request.user` (reverse `taggedData` escaping) and returns a valid result JSON using the first 10 sent profiles, wildcard = the last of them.
- Modify: `artifacts/api-server/tests/phase2.ts`…`phase6.ts` — fixture providers that return a fixed 10-person deck switch to `fixtureDeck` where the shortlist would otherwise exclude their picks. Keep each test's original assertions.
- Test: `artifacts/api-server/tests/phase7.ts` (DB section)

**Interfaces:**
- Consumes: `shortlist`, `composeInputText`, `answersFromText`, `seenProfiles`, generated `BuildCrossoverDeckBody` (now with optional `answers`).
- Produces: unchanged `build()` return shape. Session JSON gains `answers` (when supplied). Constant `ROSTER_EXHAUSTED_MESSAGE = "You've met everyone in the sample roster for now. Check your Connections, or try again later."` in `config.ts`.

Build order inside `build()`:
1. Parse body. If `answers` present: `raw = composeInputText(answers)`; save `{ input_text: raw, answers }` to session. Else legacy: `raw = input_text`, `answers = answersFromText(raw)`; save `{ input_text: raw }`.
2. Existing invalid-input / saved-profile checks (structured answers that pass Zod count as useful input).
3. Candidates = people − connected − passed. If < 30, add passed back. If < 10, log `invalid_input` and throw `AiActionError(422, "insufficient_input", ROSTER_EXHAUSTED_MESSAGE)` **before** `reserve()`.
4. `reserve()`; `list = shortlist(answers, candidates)`; send `taggedData("visitor_answers", answers)` alongside `visitor_text`, `saved_profile`, and `profiles` = `list` compacted with `career_path`.
5. `validateResult(text, list, …)` — validating against the shortlist makes any outside ID fail and retry.

`MATCHMAKER_SYSTEM` changes (keep all SECURITY, grounding, JSON-shape, length and wildcard-field rules verbatim):
- Replace the priority sentence with: "Rank by shared or related major FIRST, shared outside interests SECOND, and career path/industry fit THIRD. The supplied profiles are already a relevance shortlist; choose the best 10 of them."
- Add: "If visitor_answers.career_paths includes \"exploring\", the visitor is undecided: include people on at least 4 different career_path values, and make each why_connect mention what that person's path involves."
- Delete the "at least 4 matches from OTHER schools" and "at least 3 from OTHER majors" sentences.
- `career_tip` stays the single wildcard: an unexpected field represented by one of the 10.

- [ ] **Step 1: Write failing tests** (phase7 DB section, isolated schema seeded with the real seeder; fixture provider via `fixtureDeck`, recording each request):
  - `answers build`: build with answers `{ major:"MIS", career_paths:["exploring"], industries:[], hobbies:["Gaming","Cooking"], first_name:"Alex", school:"SJSU", year:"Junior", about:null }` succeeds; session `answers` deep-equals the input; `input_text` equals `composeInputText(answers)`; the request's `<profiles>` contains ≤30 ids.
  - `fresh second deck`: swipe right on 3 and left on 7 of deck 1, build again → none of deck 1's 10 ids are in the second request's `<profiles>`.
  - `refills from passed people`: insert left swipes for all but 12 profiles and right swipes for 0 → build succeeds and `<profiles>` contains passed ids; no id with a right/super swipe appears.
  - `roster exhausted spends no quota`: right-swipe all but 5 profiles → `insufficient_input` with `ROSTER_EXHAUSTED_MESSAGE`; `remaining()` unchanged; provider not called.
  - `rejects match outside shortlist`: provider's first reply uses an id not in `<profiles>`, second reply is valid → build succeeds after exactly 2 provider calls.
  - `same-major deck allowed`: a fixture returning 10 MIS people passes validation (diversity rule gone).
  - `text-only build still works`: `{ input_text: "I am Alex, a senior studying MIS at SJSU. I want to build accessible healthcare software and enjoy cooking and bouldering." }` succeeds and the session has no `answers`.
  - `prompt priorities`: `MATCHMAKER_SYSTEM` contains "shared or related major FIRST" and does not contain "OTHER schools" or "OTHER majors".
- [ ] **Step 2:** Run phase7 → FAIL.
- [ ] **Step 3:** Implement the store query, service changes, prompt and validator edits, `fixture-deck.ts`, and update phase2–6 fixtures as needed.
- [ ] **Step 4:** Run phase2–7 and `pnpm run typecheck` → all PASS.
- [ ] **Step 5:** Commit `feat: shortlist-based fresh deck builds from structured answers`.

---

### Task 6: Structured start page

**Files:**
- Create: `artifacts/crossover/src/lib/answers.ts`
- Create: `artifacts/crossover/tests/answers.ts` (run with `node --import tsx artifacts/crossover/tests/answers.ts`, same style as `tests/dictation.ts`)
- Create: `artifacts/crossover/src/components/crossover/chips.tsx`
- Rewrite: `artifacts/crossover/src/components/crossover/onboarding.tsx`
- Modify: `artifacts/crossover/src/pages/home.tsx` (answers state replaces `text`; `onBuild` sends `{ answers }`)

**Interfaces:**
- Consumes: `useGetCrossoverOptions`, `DeckAnswers`, `VisitorState.answers`, `VisitorState.input_text`.
- Produces:
  - `emptyAnswers(): DeckAnswers`
  - `answersFromState(state: Pick<VisitorState, "answers" | "input_text">): DeckAnswers` — returns `state.answers` if present, else `emptyAnswers()` with `about = input_text.slice(0, 280) || null`
  - `canBuild(a: DeckAnswers): boolean` — major trimmed non-empty, ≥1 career path, ≥1 hobby
  - `toggle<T>(list: T[], value: T, max: number): T[]` — selecting `"exploring"` is allowed alongside other paths
  - `addOther(list: string[], raw: string, max = 8): string[]` — trims, collapses spaces, caps at 40 chars, case-insensitive dedupe, ignores empty, no-op at max
  - `Chips({ legend, options: {value,label}[], selected, onToggle, max })` — `<fieldset>` + `<legend>`, toggle buttons with `aria-pressed`, min tap height 44px, wraps (no horizontal scroll)
  - `Onboarding` props: replace `text/setText` with `answers: DeckAnswers; setAnswers: (a: DeckAnswers) => void`; other props unchanged.

Form layout (order fixed by spec): how-it-works strip → 1. Major (input with `<datalist>` of `options.majors`, any text allowed) → 2. "Where are you headed? (pick any)" chips of `career_paths` → 3. "What problems or industries interest you? (optional)" chips → 4. "Outside of class you're into… (pick 3+)" chips of `hobbies` + "Other" text input using `addOther` → 5. "A little more (optional)" first name, school, year, one-line about (≤280) with the existing dictation button bound to `about`. Keep the quota chip, public-history disclosure, notice/error blocks and the build button. "Pick 3+" is guidance; the hard minimum is 1.

- [ ] **Step 1: Write failing tests** in `tests/answers.ts`: `canBuild` false for `emptyAnswers()`, true for `{major:"MIS", career_paths:["exploring"], hobbies:["Gym"]}`; `addOther caps and dedupes`: `addOther(["Gym"], "  gym ")` → `["Gym"]`, a 200-char string is stored at 40 chars, a 9th item is ignored; `toggle` adds then removes; `answersFromState({answers:null, input_text:"x".repeat(500)})` → `about.length === 280`.
- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3:** Implement helpers, `Chips`, the new `Onboarding`, and the `home.tsx` wiring (seed answers once from state, like `text` today).
- [ ] **Step 4:** Run the test → PASS; `pnpm run typecheck` → PASS.
- [ ] **Step 5:** Commit `feat: structured start questions`.

---

### Task 7: Cards, first-card hint, loading copy

**Files:**
- Modify: `artifacts/crossover/src/components/crossover/match-card.tsx` — show `label` and `description` of `profile.career_path` (from options) as one line under the headline
- Modify: `artifacts/crossover/src/components/crossover/swipe-deck.tsx` — one-time hint
- Modify: `artifacts/crossover/src/components/crossover/build-loading.tsx` — `LINES = ['Matching your major...', 'Finding shared interests...', 'Mapping career paths...', 'Finding your wildcard...']`
- Create: `artifacts/crossover/src/lib/hint.ts` — `hintSeen(): boolean`, `markHintSeen(): void`, key `crossover.swipeHint.v1`, both try/catch (failure → `hintSeen()` returns false, `markHintSeen()` no-ops)
- Test: add to `artifacts/crossover/tests/answers.ts` a `hint` case with a stubbed throwing `localStorage` (no throw, returns false)

**Interfaces:**
- Consumes: `CrossoverOptions.career_paths`, `SampleProfile.career_path`.
- Produces: `MatchCard` gains prop `path?: { label: string; description: string }`.

- [ ] **Step 1:** Write the `hint` test → run → FAIL.
- [ ] **Step 2:** Implement `hint.ts`; show "Swipe right to connect, left to pass" above the first card when `!hintSeen()` and no swipes exist in this deck; call `markHintSeen()` after the first swipe.
- [ ] **Step 3:** Add the path line to `MatchCard` and pass it from `SwipeDeck` (pass `undefined` for the "next card" preview); update loading lines.
- [ ] **Step 4:** Test + typecheck → PASS.
- [ ] **Step 5:** Commit `feat: career path on cards and first-swipe hint`.

---

### Task 8: End-of-deck call to action

**Files:**
- Modify: `artifacts/crossover/src/components/crossover/deck-complete.tsx`

**Interfaces:** props unchanged.

- [ ] **Step 1:** When `summary.connections_made >= 1`: primary (gradient) button is a `Link` to `/connections` labeled `Message your connections (${n})`, `data-testid="link-message-connections"`; "Build a new deck (…)" moves to the secondary row with Undo (keeps `data-testid="button-new-deck"`); the old secondary Connections link is removed. When `n === 0`: current layout unchanged.
- [ ] **Step 2:** `pnpm run typecheck` → PASS (rendered behavior is verified in Task 9).
- [ ] **Step 3:** Commit `feat: point finished decks to connections`.

---

### Task 9: Docs and full verification

**Files:**
- Create: `docs/phase-7.md` (what changed, matching weights, freshness rules, roster counts, verification results)
- Modify: `replit.md` — Product line (Phase 7), Run & Operate (`test:phase7`, `node --import tsx artifacts/crossover/tests/answers.ts`), Where things live (`vocab.ts`, `shortlist.ts`), Architecture decisions (shortlist + freshness), roster size.

- [ ] **Step 1:** Run `pnpm run typecheck`, `pnpm run build`, phase2–7, `artifacts/crossover/tests/answers.ts`, `tests/dictation.ts`, the streak test. Expected: all PASS.
- [ ] **Step 2:** Start API + frontend locally; with Playwright at 375×812 (deviceScaleFactor 1), check the start page: all five sections render, chips wrap, no horizontal overflow (`document.documentElement.scrollWidth <= 375`), Build disabled until major + 1 path + 1 hobby, no console errors. If `ANTHROPIC_API_KEY` is available, complete a build and confirm card path lines, the hint and the end-of-deck CTA; otherwise state clearly that the live AI flow must be checked on Replit after publishing.
- [ ] **Step 3: Replit dry run.** Reproduce Replit's own commands, in order, from a clean checkout of the branch:
  - `pnpm install --frozen-lockfile` → succeeds, `git status` shows no lockfile change.
  - `pnpm --filter @workspace/db run push` → reports no schema changes.
  - `pnpm --filter @workspace/api-server run build` and `pnpm --filter @workspace/crossover run build` → both succeed (`artifacts/crossover/dist/public` exists).
  - `PORT=8080 NODE_ENV=production node --enable-source-maps artifacts/api-server/dist/index.mjs` against a database previously seeded with only the original 60 profiles → `/api/healthz` is 200, the log shows the roster top-up, `/api/crossover/options` and `/api/crossover/profiles` return 200 with `career_path` on every profile, and a restart adds nothing.
  - `git status` → clean apart from intended files; the generated API folders are committed.
- [ ] **Step 4:** Write `docs/phase-7.md` (including a short "After you publish on Replit" checklist: pull/merge the branch in Replit, Publish, open the live URL on a phone, build a deck as an undecided MIS student, build a second deck and confirm new people, finish a deck and tap "Message your connections") and update `replit.md` with the actual results.
- [ ] **Step 5:** Commit `docs: phase 7 notes` and push the branch.
