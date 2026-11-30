import assert from "node:assert/strict";
import { CAREER_PATHS, HOBBIES, INDUSTRIES, MAJOR_GROUPS, relatedMajors } from "../src/lib/vocab";
import { normalize } from "../src/lib/matchmaking/validate";
import { sampleProfiles } from "../src/lib/sample-profiles";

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
