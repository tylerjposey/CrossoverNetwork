import assert from "node:assert/strict";
import { CAREER_PATHS, HOBBIES, INDUSTRIES, MAJOR_GROUPS, relatedMajors } from "../src/lib/vocab";
import { normalize } from "../src/lib/matchmaking/validate";
import { careerPathOf, sampleProfiles } from "../src/lib/sample-profiles";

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
