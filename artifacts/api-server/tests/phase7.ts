import assert from "node:assert/strict";
import { CAREER_PATHS, HOBBIES, INDUSTRIES, MAJOR_GROUPS, relatedMajors } from "../src/lib/vocab";
import { normalize } from "../src/lib/matchmaking/validate";
import { careerPathOf, sampleProfiles, withCareerPath } from "../src/lib/sample-profiles";
import { randomUUID } from "node:crypto";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import pg from "pg";
import { pool } from "@workspace/db";
import {
  CareerPathId, GetCrossoverOptionsResponse, GetCrossoverProfilesResponse, GetCrossoverStateResponse,
  BuildCrossoverDeckBody,
} from "@workspace/api-zod";
import { buildOptions } from "../src/lib/options";
import { DeckStore } from "../src/lib/deck-store";
import { ConnectionStore } from "../src/lib/connection-store";
import { AiActionError, MatchmakingService } from "../src/lib/matchmaking/service";
import { INPUT_MESSAGE } from "../src/lib/matchmaking/config";
import type { Profile } from "@workspace/db";
import type { DeckAnswers } from "@workspace/api-zod";
import {
  CAREER_MATCH, EXPLORING_MIN_PATHS, EXPLORING_PATH_CAP, PER_HOBBY, PER_INDUSTRY, RELATED_MAJOR, SAME_MAJOR, WILDCARD_SLOTS,
  scoreProfile, shortlist,
} from "../src/lib/matchmaking/shortlist";
import { answersFromText, composeInputText } from "../src/lib/matchmaking/answers";
import { hasUsefulInput } from "../src/lib/matchmaking/input";

// ---- Pure section: no database needed ----
assert.equal(CAREER_PATHS.find((p) => p.id === "exploring")!.label, "Not sure yet, exploring");
assert(CAREER_PATHS.every((p) => p.description.length > 0 && p.description.length <= 110));
assert(HOBBIES.length >= 38 && HOBBIES.length <= 45);
assert.equal(new Set(HOBBIES.map((h) => h.toLowerCase())).size, HOBBIES.length);
const mis = relatedMajors("Management Information Systems");
for (const m of ["computer science", "information science", "data science", "business", "accounting", "finance"]) assert(mis.has(normalize(m)), m);
assert(!mis.has("mis"));
assert(!relatedMajors("MIS").has(normalize("Marine Biology")));
// Every roster major belongs to a group; every roster interest is a known hobby.
const grouped = new Set(MAJOR_GROUPS.flat().map(normalize));
for (const p of sampleProfiles) {
  assert(grouped.has(normalize(p.major)), `ungrouped major ${p.major}`);
  for (const i of p.interests) assert(HOBBIES.includes(i), `unknown hobby ${i}`);
}
assert.equal(new Set(CAREER_PATHS.map((p) => p.id)).size, CAREER_PATHS.length);
assert.equal(INDUSTRIES.length, 12);
console.log("PASS vocabulary");

// Roster shape: ~150 people, a deep MIS cluster spread across MIS career paths.
const key = (p: { first_name: string; school: string; major: string }) => `${p.first_name}|${p.school}|${p.major}`;
assert(sampleProfiles.length >= 140 && sampleProfiles.length <= 160);
assert.equal(new Set(sampleProfiles.map(key)).size, sampleProfiles.length);
const misPeople = sampleProfiles.filter((p) => normalize(p.major) === "mis");
assert(misPeople.length >= 15 && misPeople.length <= 20);
const misPaths = new Set(misPeople.map(careerPathOf));
for (const id of ["business_analyst", "consulting", "product", "data_analytics", "cybersecurity", "it_project_management", "erp_crm", "ux", "sales_engineering"] as const) assert(misPaths.has(id), id);
for (const m of ["Computer Science", "Information Science", "Data Science", "Business", "Accounting", "Finance"]) {
  const n = sampleProfiles.filter((p) => normalize(p.major) === normalize(m)).length;
  assert(n >= 5 && n <= 8, m);
}
assert(sampleProfiles.every((p) => p.interests.length >= 3 && p.interests.length <= 4 && p.interests.every((h) => HOBBIES.includes(h))));
const use = new Map<string, number>();
sampleProfiles.forEach((p) => p.interests.forEach((h) => use.set(h, (use.get(h) ?? 0) + 1)));
assert(HOBBIES.every((h) => (use.get(h) ?? 0) >= 3));
assert(sampleProfiles.every((p) => CAREER_PATHS.some((c) => c.id === careerPathOf(p)) && careerPathOf(p) !== "exploring"));
assert(sampleProfiles.filter((p) => /undecided|wasn't sure|not sure/i.test(p.career_goals + p.ask_me_about)).length >= 2);
assert(sampleProfiles.every((p) => !/@|https?:|www\.|\d{3}[\s.-]?\d{4}/.test(JSON.stringify(p))));
assert.throws(() => careerPathOf({ first_name: "Nobody", school: "Nowhere", major: "MIS" }));
console.log("PASS roster shape");

// ---- Contract: generated enums and schemas match the vocabulary ----
assert.deepEqual(Object.values(CareerPathId), CAREER_PATHS.map((p) => p.id));
assert.deepEqual(GetCrossoverProfilesResponse.element.shape.career_path.options, CAREER_PATHS.map((p) => p.id));
const answersSchema = GetCrossoverStateResponse.shape.answers.options[0];
const goodAnswers = { major: "MIS", career_paths: ["business_analyst", "exploring"], industries: ["healthcare"],
  hobbies: ["Bouldering"], first_name: "Alex", school: null, year: null, about: null };
assert(answersSchema.safeParse(goodAnswers).success);
assert(answersSchema.safeParse({ ...goodAnswers, first_name: undefined, school: undefined, year: undefined, about: undefined }).success);
for (const bad of [
  { ...goodAnswers, major: "" }, { ...goodAnswers, career_paths: [] }, { ...goodAnswers, career_paths: ["astronaut"] },
  { ...goodAnswers, career_paths: Array(7).fill("ux") }, { ...goodAnswers, industries: Array(7).fill("tech") },
  { ...goodAnswers, hobbies: [] }, { ...goodAnswers, hobbies: Array(9).fill("Chess") }, { ...goodAnswers, hobbies: ["x".repeat(41)] },
  { ...goodAnswers, about: "x".repeat(281) }, { ...goodAnswers, extra: 1 },
]) assert(!answersSchema.strict().safeParse(bad).success, JSON.stringify(bad).slice(0, 80));
assert(BuildCrossoverDeckBody.strict().safeParse({ input_text: "MIS student" }).success);
assert(BuildCrossoverDeckBody.strict().safeParse({ answers: goodAnswers }).success);
// Career path is always computed; a non-roster profile falls back instead of throwing.
assert.equal(withCareerPath({ first_name: "Nobody", school: "Nowhere", major: "MIS" }).career_path, "exploring");
assert.equal(withCareerPath(sampleProfiles[0]).career_path, careerPathOf(sampleProfiles[0]));
console.log("PASS contract: CareerPathId enum, DeckAnswers bounds, optional DeckInput fields, career_path fallback");

// ---- Shortlist scoring ----
const roster: Profile[] = sampleProfiles.map((p, i) => ({ ...p, id: i + 1, is_sample: true }));
const blank = (id: number, major: string, interests: string[] = [], text = ""): Profile => ({
  id, first_name: `Test${id}`, school: "Nowhere", major, year: "Senior", headline: text, career_goals: "",
  interests, ask_me_about: "", is_sample: true,
});
const answers = (a: Partial<DeckAnswers>): DeckAnswers => ({ major: "MIS", career_paths: ["exploring"], industries: [], hobbies: ["Chess"], ...a });
{
  const typed = answers({ major: "Management Information Systems" });
  const misScore = scoreProfile(typed, blank(1, "MIS"));
  const csScore = scoreProfile(typed, blank(2, "computer science"));
  assert(misScore >= SAME_MAJOR);
  assert(csScore >= RELATED_MAJOR && csScore < misScore);
  assert.equal(scoreProfile(typed, blank(3, "Marine Biology")), 0);
  console.log("PASS normalizes typed majors");

  const hob = answers({ hobbies: ["Cooking", "Chess", "Gaming", "Yoga", "Hiking"] });
  const two = blank(10, "MIS", ["Cooking", "chess"]), none = blank(11, "MIS", ["Surfing"]);
  assert(scoreProfile(hob, two) > scoreProfile(hob, none));
  assert.deepEqual(shortlist(hob, [none, two]).map((p) => p.id), [10, 11]);
  assert.equal(scoreProfile(hob, blank(12, "MIS", ["Cooking", "Chess", "Gaming", "Yoga", "Hiking"])), SAME_MAJOR + 3 * PER_HOBBY);
  const pathed = roster.find((p) => normalize(p.major) === "mis")!;
  const path = careerPathOf(pathed);
  assert.equal(scoreProfile(answers({ career_paths: [path] }), pathed) - scoreProfile(answers({}), pathed), CAREER_MATCH);
  assert.equal(scoreProfile(answers({ career_paths: [path, "exploring"] }), pathed) - scoreProfile(answers({}), pathed), CAREER_MATCH);
  // An unknown (drifted) row never throws and never earns a career match.
  assert.equal(scoreProfile(answers({ career_paths: ["exploring"] }), blank(13, "MIS")), SAME_MAJOR);
  console.log("PASS hobbies and career count");

  // Industry keywords match whole words only: "said"/"happy" do not hit "ai"/"app".
  const tech = answers({ industries: ["tech"] });
  assert(INDUSTRIES.find((i) => i.id === "tech")!.keywords.includes("ai"));
  assert(INDUSTRIES.find((i) => i.id === "tech")!.keywords.includes("app"));
  assert(INDUSTRIES.find((i) => i.id === "government")!.keywords.includes("state"));
  assert.equal(scoreProfile(tech, blank(20, "Marine Biology", [], "She said she was happy")), 0);
  assert.equal(scoreProfile(answers({ industries: ["government"] }), blank(21, "Marine Biology", [], "Studying at San Jose Statewide")), 0);
  assert.equal(scoreProfile(tech, blank(22, "Marine Biology", [], "Building an AI app")), PER_INDUSTRY);
  assert.equal(scoreProfile(answers({ industries: ["tech", "healthcare", "finance"] }),
    blank(23, "Marine Biology", [], "AI for hospital banking")), 2 * PER_INDUSTRY);
  console.log("PASS industry keywords use word boundaries, max 2 counted");

  const explore = answers({ major: "MIS", career_paths: ["exploring"], hobbies: ["Gaming", "Cooking"], industries: [] });
  const list = shortlist(explore, roster);
  assert.equal(list.length, 30);
  assert.equal(new Set(list.map((p) => p.id)).size, 30);
  const main = list.slice(0, 30 - WILDCARD_SLOTS);
  const counts = new Map<string, number>();
  main.forEach((p) => counts.set(careerPathOf(p), (counts.get(careerPathOf(p)) ?? 0) + 1));
  assert(counts.size >= EXPLORING_MIN_PATHS, `only ${counts.size} paths`);
  assert(Math.max(...counts.values()) <= EXPLORING_PATH_CAP);
  const misRelated = relatedMajors("MIS");
  const near = (p: Profile) => normalize(p.major) === "mis" || misRelated.has(normalize(p.major));
  assert(list.filter(near).length >= 10);
  console.log("PASS exploring spans paths");

  for (const p of list.slice(-WILDCARD_SLOTS)) assert(!near(p), `wildcard ${p.major}`);
  const focused = shortlist(answers({ career_paths: ["business_analyst"], hobbies: ["Cooking"] }), roster);
  assert.equal(focused.length, 30);
  for (const p of focused.slice(-WILDCARD_SLOTS)) assert(!near(p), `wildcard ${p.major}`);
  assert(focused.slice(0, 5).every((p) => normalize(p.major) === "mis"));
  console.log("PASS wildcards included");

  // Deterministic: same inputs (in any order) give the same shortlist; few candidates give a shorter list.
  assert.deepEqual(shortlist(explore, [...roster].reverse()).map((p) => p.id), list.map((p) => p.id));
  assert.deepEqual(shortlist(explore, roster).map((p) => p.id), list.map((p) => p.id));
  assert.equal(shortlist(explore, roster.slice(0, 7)).length, 7);
  assert.equal(shortlist(explore, []).length, 0);
  console.log("PASS shortlist is deterministic and short when candidates are few");

  const full = answers({ major: "MIS", career_paths: ["exploring", "ux"], industries: ["healthcare"],
    hobbies: ["Bouldering", "Cooking"], school: "SJSU", first_name: "Alex", year: "Senior", about: "I like building things." });
  const text = composeInputText(full);
  for (const s of ["MIS", "Bouldering", "Cooking", "Not sure yet, exploring", "UX research & design", "Healthcare", "SJSU", "Alex", "Senior", "I like building things."]) {
    assert(text.includes(s), s);
  }
  assert(!composeInputText(answers({})).includes("School"));
  const huge = composeInputText({ major: "M".repeat(150), career_paths: CAREER_PATHS.slice(0, 6).map((c) => c.id),
    industries: Array(6).fill("x".repeat(60)), hobbies: Array.from({ length: 8 }, (_, i) => `${i}${"h".repeat(39)}`),
    first_name: "F".repeat(100), school: "S".repeat(150), year: "Y".repeat(100), about: "A".repeat(280) });
  assert(huge.length <= 1000, `length ${huge.length}`);
  assert(huge.includes("M".repeat(150)));
  for (let i = 0; i < 8; i++) assert(huge.includes(`${i}${"h".repeat(39)}`));
  const minimal = answers({ major: "MIS", career_paths: ["exploring"], hobbies: ["Chess"], industries: [] });
  assert(hasUsefulInput(composeInputText(minimal)), composeInputText(minimal));
  console.log("PASS composeInputText");

  const parsed = answersFromText("I study MIS at SJSU and enjoy cooking and bouldering");
  assert.equal(normalize(parsed.major), "mis");
  assert(parsed.hobbies.includes("Cooking") && parsed.hobbies.includes("Bouldering"));
  assert.deepEqual(parsed.career_paths, ["exploring"]);
  assert.deepEqual(parsed.industries, []);
  assert.equal(normalize(answersFromText("Management Information Systems major into UX research & design and fintech finance").major), "mis");
  assert.deepEqual(answersFromText("Management Information Systems major into UX research & design").career_paths, ["ux"]);
  assert.equal(answersFromText("I like the mission").major, "");
  assert.equal(answersFromText("Computer Science student").major, "Computer Science");
  console.log("PASS answersFromText");
}

// ---- DB section: isolated schema seeded by the real seeder ----
const run = promisify(execFile);
const schema = `crossover_phase7_test_${randomUUID().replaceAll("-", "")}`;
const env = { ...process.env, PGOPTIONS: `-c search_path=${schema},public` };
const database = new pg.Pool({ connectionString: process.env.DATABASE_URL, options: `-c search_path=${schema},public` });
const seed = async () => run(process.execPath, ["--import", "tsx", "-e",
  "(async()=>{const {seedIfEmpty}=await import('./src/lib/seed.ts');const {pool}=await import('@workspace/db');await seedIfEmpty();await pool.end();})().catch(e=>{console.error(e);process.exit(1)});"],
{ cwd: process.cwd(), env });
try {
  await pool.query(`CREATE SCHEMA ${schema}`);
  for (const table of ["profiles", "usage_log", "sessions", "ai_requests", "swipes"]) {
    await pool.query(`CREATE TABLE ${schema}.${table} (LIKE public.${table} INCLUDING ALL)`);
  }
  await pool.query(`CREATE SEQUENCE ${schema}.profiles_id_seq`);
  await pool.query(`ALTER TABLE ${schema}.profiles ALTER COLUMN id SET DEFAULT nextval('${schema}.profiles_id_seq')`);
  await seed();
  const people = (await database.query("SELECT * FROM profiles ORDER BY id")).rows;
  assert.equal(people.length, sampleProfiles.length);

  const options = GetCrossoverOptionsResponse.parse(buildOptions(people));
  assert(options.majors.includes("MIS"));
  assert.deepEqual(options.majors, [...new Set(people.map((p) => p.major))].sort());
  assert.deepEqual(options.career_paths, CAREER_PATHS.map(({ id, label, description }) => ({ id, label, description })));
  assert.deepEqual(options.industries, INDUSTRIES.map(({ id, label }) => ({ id, label })));
  assert.deepEqual(options.hobbies, [...HOBBIES]);
  assert(!("keywords" in options.industries[0]));
  console.log("PASS options: career paths, industries without keywords, hobbies, distinct sorted roster majors");

  const listed = GetCrossoverProfilesResponse.parse(people.map(withCareerPath));
  assert(listed.every((p, i) => p.career_path === careerPathOf(people[i])));
  console.log("PASS every listed profile carries its computed career_path");

  // An old swipe snapshot (no career_path anywhere) still yields a valid Connection.
  const sid = randomUUID(), deckId = randomUUID();
  const visitor = { first_name: "Alex", school: "SJSU", major: "MIS", year: "Senior", career_goals: "Healthcare software", interests: ["Bouldering"] };
  await database.query("INSERT INTO sessions(id,data,expires_at) VALUES($1,$2,clock_timestamp()+interval '1 day')",
    [sid, JSON.stringify({ deck_id: deckId })]);
  await database.query("INSERT INTO swipes(session_id,deck_id,profile_id,direction,match_snapshot) VALUES($1,$2,$3,'right',$4)",
    [sid, deckId, people[0].id, JSON.stringify({ profile_id: people[0].id, match_score: 90,
      why_connect: "You both care about healthcare software.", icebreaker: "Hi!", visitor_profile: visitor })]);
  const [connection] = await new ConnectionStore(database).connections(sid);
  assert.equal(connection.profile.career_path, careerPathOf(people[0]));
  console.log("PASS connections built from old snapshots include the computed career_path");

  const decks = new DeckStore(database);
  assert.equal((await decks.state(sid)).answers, null);
  await database.query("UPDATE sessions SET data=data || $2::jsonb WHERE id=$1", [sid, JSON.stringify({ answers: goodAnswers })]);
  assert.deepEqual((await decks.state(sid)).answers, goodAnswers);
  await database.query("UPDATE sessions SET data=data || $2::jsonb WHERE id=$1", [sid, JSON.stringify({ answers: { major: "" } })]);
  assert.equal((await decks.state(sid)).answers, null);
  console.log("PASS state.answers: null when absent, parsed when valid, null when invalid");
  // Until answers are wired into the build, a body without input_text is
  // rejected before any build is reserved or the provider is called.
  let providerCalls = 0;
  const builder = new MatchmakingService(decks, async () => { providerCalls++; throw new Error("provider must not be called"); });
  const edited = randomUUID();
  await database.query("INSERT INTO sessions(id,data,expires_at) VALUES($1,$2,clock_timestamp()+interval '1 day')",
    [edited, JSON.stringify({ edited_profile: visitor })]);
  for (const [session, body] of [[sid, { answers: goodAnswers }], [edited, {}], [edited, { answers: goodAnswers }]] as const) {
    await assert.rejects(() => builder.build(session, body, people),
      (e) => e instanceof AiActionError && e.status === 400 && e.code === "invalid_input" && e.message === INPUT_MESSAGE);
  }
  assert.equal(providerCalls, 0);
  assert.equal((await database.query("SELECT COUNT(*)::int AS n FROM ai_requests")).rows[0].n, 0);
  assert.equal((await database.query("SELECT COUNT(*)::int AS n FROM usage_log WHERE status='invalid_input'")).rows[0].n, 3);
  assert.equal((await decks.state(edited)).remaining_builds, 5);
  console.log("PASS answers-only and empty deck bodies get 400 invalid_input without reserving a build or calling AI");
  console.log("ALL PHASE 7 TESTS PASSED (fixture data only; no AI)");
} finally {
  await database.end();
  await pool.query(`DROP SCHEMA IF EXISTS ${schema} CASCADE`);
  await pool.end();
}
