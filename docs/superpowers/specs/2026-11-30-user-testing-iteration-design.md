# Crossover: post-user-testing iteration (Demo Day)

## Why

Two classmates (Aditya, Belinda) tested Crossover in class. Their critiques:

1. **The start page forces a brain dump.** One large free-text box ("the amount of detail to write at the start is a lot"). Both asked for a few structured questions instead, to reduce fatigue.
2. **"Build a new deck" shows an old set of people.** Root cause: every build sends the full roster and nothing excludes people the visitor already swiped on, so the same input returns mostly the same 10.
3. **Matches didn't feel related to the user's interests.** Root cause: the prompt ranks career goals first, interests second and school/major last, and both the prompt and `validate.ts` *force* diversity (≥3 other majors, ≥4 other schools, plus a wildcard). Thin free-text input makes it worse. The roster is also too thin to match on: 49 majors across 60 people, most majors with one person, and 28 distinct hobbies.
4. **No next step after the deck ends.** "Deck complete" makes "Build a new deck" the primary button; Connections (where drafts and simulated replies live) is a small secondary button. Aditya expected a help page or guidance.

**Demo Day audience:** 5 new students who did not test it before. Most are **MIS majors who are not sure what career they want.**

**Success:** each Demo Day tester answers a few taps, gets a first deck where several people clearly share their major (or a related one) and hobbies, sees the range of careers MIS can lead to, gets fresh people on a second deck, and is pointed to message their connections at the end.

## What a good match means (owner's definition)

A card should feel relatable on four fronts: **common career path, common career interests, common or related major, and common outside interests (extracurriculars/hobbies).**

## Goals

- Replace the free-text start page with structured, mostly tappable questions.
- Matching prioritizes shared/related major and shared hobbies, then career fit.
- For "Not sure yet" visitors, the deck deliberately spans several career paths (owner chose **option A: show the options**), still ranked by shared major and hobbies, and each card explains what that path is like.
- New decks never repeat people the visitor already swiped on.
- End of deck leads to Connections when there are connections.
- Light, in-context guidance (not a separate help page).
- Roster grown to ~150 fictional people with a deep MIS cluster.

## Non-goals

- Accounts, login, real people or real messaging.
- Changing quotas (5/hour visitor, 200/day global), the history page, redaction or the simulated-reply feature.
- A full help/FAQ page.
- Removing the editable "Your card" review step (it stays, prefilled from the answers).

## Anti-goals (would be a failure even if it technically works)

- A deck that feels random or mostly unrelated to the visitor's major and hobbies.
- An undecided student stalling on a career question that assumes they know the answer.
- A second deck that shows people they already swiped on.
- Modifying or deleting existing roster rows, IDs, swipes or connection snapshots.
- Presenting fictional sample people or simulated replies as real.

## Approaches considered (matching)

- **A. AI does everything with a bigger prompt.** Fewest changes, but 2.5× input per build (slower, costlier, may need a longer deadline), and "rank major/hobbies first" stays a request the model can drift from.
- **B. App shortlists, AI picks and writes. ← chosen.** Deterministic scoring guarantees relatability and freshness; the AI still chooses the final 10, the wildcard and writes the personal text. Faster and cheaper than today. Costs more code and a hand-written related-majors map.
- **C. App does all matching, AI only writes.** Most predictable, but loses nuanced pairings and weakens the "AI app" story.

**Owner picked B** because the testers' complaint was relatability, and B is the only option that guarantees it in code while keeping AI-written personalization.

## Design

### 1. Structured start page (replaces the textarea)

```
 1. Your major            [ MIS        ▾ ]   (type any major)
 2. Where are you headed? (pick any)       chips, multi-select
    Consulting · Business/Systems analyst · Product · Data & analytics ·
    Cybersecurity · IT project mgmt · ERP/CRM systems · UX · Sales engineering ·
    Software dev · Finance · Marketing · Healthcare · ... · [Not sure yet, exploring]
 3. Problems or industries you care about (optional, multi-select chips)
    Healthcare · Climate · Finance · Education · Sports · Entertainment · ...
 4. Outside of class you're into... (pick 3+, chips + "other" free entry)
 5. A little more (optional): first name · school · year · one line about you (dictation stays here)
                         [ Build my deck ]
```

- Major is required; at least one career choice (including "Not sure yet") and at least one hobby are required. Everything else optional.
- A three-step "how it works" strip sits above the form: *Answer a few questions → Swipe right on people → Message them.*
- The quota chip and the public-history disclosure stay.
- Answers persist in session like `input_text` does today, so a failed build or refresh never loses them.

### 2. Build API

- `POST /crossover/deck` body gains a structured `answers` object (major, career_paths[], industries[], hobbies[], first_name?, school?, year?, about?). Update `lib/api-spec/openapi.yaml` and regenerate clients/Zod.
- The server composes a short readable `input_text` from the answers. It is still used for history/logging, the grounding check in `validateResult`, and the existing insufficient-input path. Plain `input_text`-only requests may keep working for backward compatibility.

### 3. Roster (~150 fictional people)

- Keep all existing rows unchanged; add new rows via the existing top-up seeding (first name + school + major key).
- **MIS cluster: 15–20 people**, spread across career paths: business/systems analyst, IT/tech consulting, product management, data & analytics, cybersecurity, IT project management, ERP/CRM (SAP, Salesforce), UX, sales engineering. Mix of students and 1–3 years out.
- **Neighboring majors 5–8 each:** Computer Science, Information Science, Data Science, Business, Accounting, Finance. Other common majors (Marketing, Nursing, Psychology, engineering, Communications, Biology) deepened to several each. Rare majors stay at 1–2.
- **2–3 "was undecided" stories** (career_goals / ask_me_about reflect finding their path).
- **Hobby vocabulary ~40** common activities (e.g. gym, running, gaming, cooking, music, photography, volunteering, faith groups, Greek life, intramurals, entrepreneurship clubs, hiking); 3–4 per person so each hobby is widely shared. The start page's hobby chips use this same vocabulary.
- Every person has a **career path tag** from the same list as question 2.

### 4. Matching (approach B)

1. **Candidates:** all profiles minus every profile this session has swiped on in any deck (`swipes` by session). If fewer than ~30 remain, allow back people the visitor passed on (left swipes) but never existing connections.
2. **Score** each candidate deterministically:
   - Major: same = strong, related (hand-written related-majors map, e.g. MIS ↔ CS, Information Science, Data Science, Business, Accounting) = medium.
   - Hobbies: points per shared hobby.
   - Career path: points for overlap with the visitor's chosen paths; industries as a smaller bonus.
3. **Shortlist ~30.** If the visitor chose "Not sure yet", the shortlist must span several career paths (cap per path) so the deck works as a map of options. Include a handful of off-field candidates for the wildcard.
4. **AI step:** send only the shortlist + structured answers. The new prompt priority is shared/related major, then shared hobbies, then career fit. Remove the "≥3 other majors" rule from the prompt and from `validate.ts`. Keep exactly one wildcard (`career_tip`) as a labeled card. AI still writes `why_connect` and icebreakers.
5. **Card copy:** each card shows the person's career path with a one-line plain description of that path (static text, no AI). For "Not sure yet" visitors this is the "what this path is like" explanation.

### 5. End of deck and guidance

- `DeckComplete`: when connections ≥ 1, the primary button becomes **"Message your connections (N)"** → `/connections`; "Build a new deck" becomes secondary. With 0 connections, the current layout stays.
- One-time hint on the first card: "Swipe right to connect, left to pass" (dismissed after the first swipe; remembered per browser).

## Constraints

- No accounts; anonymous sessions only. Quotas, redaction, history and labeling rules stay as documented in `replit.md`.
- Startup seeds **data, not schema**. Prefer no DB schema change (see builder calls below).
- Fixture-provider tests only; no paid AI calls in tests. Existing phase 2–6 tests must keep passing (update any that assert the removed major-diversity rule).
- Mobile-first (375px wide) with no horizontal overflow.

## Calls made by Claude (owner to check)

- **Career path tags live in code, not a new DB column.** A lookup in `sample-profiles.ts` keyed by first name + school + major gives each roster person their career path, including the existing 60. This avoids a schema change and avoids modifying existing rows.
- **School diversity:** the "≥4 other schools" rule is softened rather than kept strict, since the owner did not list school as a commonality. Same-school is neither required nor penalized.
- **Hobby/career/industry lists** are a fixed vocabulary shared by the form and the roster, with an "other" entry for hobbies.
- **Fresh-deck fallback** reuses passed people only when unseen candidates run low; connections never repeat.
- **First-card hint** remembered with try/catch-wrapped `localStorage`.
- Loading-screen lines ("Scanning schools…", "Finding your wildcard…") updated to match the new matching order.

## Left to the builder

- Exact scoring weights and shortlist size (start ~30, tune with fixture tests).
- The exact related-majors map and the path descriptions' wording.
- Writing the ~90 new fictional profiles (no contact details, consistent with the existing style).
- A new `test:phase7` covering: answers → composed input, exclusion of swiped people across decks, MIS + "Not sure yet" shortlist spanning multiple paths, removal of the major-diversity rule, and the new deck-complete CTA.
