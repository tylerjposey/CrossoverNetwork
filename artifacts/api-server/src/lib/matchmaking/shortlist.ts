import type { Profile } from "@workspace/db";
import type { DeckAnswers } from "@workspace/api-zod";
import { INDUSTRIES, canonicalMajor, relatedMajors, type CareerPathId } from "../vocab";
import { withCareerPath } from "../sample-profiles";

// Deterministic pre-filter: score every candidate and keep a shortlist that
// is the only part of the roster sent to the AI. Weights are tunable.
export const SAME_MAJOR = 40;
export const RELATED_MAJOR = 20;
export const PER_HOBBY = 10;
const MAX_HOBBIES = 3;
export const CAREER_MATCH = 25;
export const PER_INDUSTRY = 5;
const MAX_INDUSTRIES = 2;
export const WILDCARD_SLOTS = 4;
export const EXPLORING_PATH_CAP = 4;
export const EXPLORING_MIN_PATHS = 5;

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
/** Case-insensitive whole-word matcher, so "ai" does not hit "said". */
export const wordPattern = (terms: string[]) =>
  new RegExp(`(?<![\\p{L}\\p{N}])(?:${terms.map(escape).join("|")})(?![\\p{L}\\p{N}])`, "iu");

const industryPatterns = new Map(INDUSTRIES.map((i) => [i.id, wordPattern(i.keywords)]));

/** Never throws: a row that is not on the roster counts as "exploring". */
const pathOf = (p: Profile): CareerPathId => withCareerPath(p).career_path;

type MajorFit = "same" | "related" | "unrelated";
function majorFit(answers: DeckAnswers, p: Profile, related = relatedMajors(answers.major)): MajorFit {
  const major = canonicalMajor(p.major);
  if (major === canonicalMajor(answers.major)) return "same";
  return related.has(major) ? "related" : "unrelated";
}

function sharedHobbies(answers: DeckAnswers, p: Profile): number {
  const wanted = new Set(answers.hobbies.map((h) => h.trim().toLowerCase()));
  return new Set(p.interests.map((h) => h.trim().toLowerCase()).filter((h) => wanted.has(h))).size;
}

function score(answers: DeckAnswers, p: Profile, related: Set<string>): number {
  const fit = majorFit(answers, p, related);
  let total = fit === "same" ? SAME_MAJOR : fit === "related" ? RELATED_MAJOR : 0;
  total += Math.min(sharedHobbies(answers, p), MAX_HOBBIES) * PER_HOBBY;
  // "exploring" is a stance, not a path: it never earns a career match.
  const path = pathOf(p);
  if (path !== "exploring" && answers.career_paths.includes(path)) total += CAREER_MATCH;
  const text = `${p.career_goals} ${p.headline} ${p.ask_me_about}`;
  const hits = [...new Set(answers.industries)].filter((id) => industryPatterns.get(id)?.test(text)).length;
  return total + Math.min(hits, MAX_INDUSTRIES) * PER_INDUSTRY;
}

export function scoreProfile(answers: DeckAnswers, p: Profile): number {
  return score(answers, p, relatedMajors(answers.major));
}

/**
 * Top candidates by score (ties by id), plus WILDCARD_SLOTS profiles from
 * unrelated majors at the end. Exploring visitors get at most
 * EXPLORING_PATH_CAP main picks per career path, so the list spans paths;
 * if that leaves the list short, it is topped up from the skipped profiles.
 * When `candidates` cannot fill `size`, every candidate is kept and the
 * remaining slots (main and wildcard) are filled from `fallback` the same way.
 */
export function shortlist(answers: DeckAnswers, candidates: Profile[], size = 30, fallback: Profile[] = []): Profile[] {
  const first = pick(answers, candidates, size, WILDCARD_SLOTS);
  const room = size - first.main.length - first.wild.length;
  const extra = room > 0 && fallback.length
    ? pick(answers, fallback, room, WILDCARD_SLOTS - first.wild.length)
    : { main: [], wild: [] };
  return [...first.main, ...extra.main, ...first.wild, ...extra.wild];
}

function pick(answers: DeckAnswers, candidates: Profile[], size: number, wildSlots: number): { main: Profile[]; wild: Profile[] } {
  const related = relatedMajors(answers.major);
  const scored = candidates.map((p) => ({
    p, score: score(answers, p, related), hobbies: sharedHobbies(answers, p),
    unrelated: majorFit(answers, p, related) === "unrelated",
  }));
  const wild = scored.filter((s) => s.unrelated)
    .sort((a, b) => b.hobbies - a.hobbies || a.p.id - b.p.id)
    .slice(0, Math.max(0, Math.min(wildSlots, size)));
  const reserved = new Set(wild.map((s) => s.p.id));
  const ranked = scored.filter((s) => !reserved.has(s.p.id)).sort((a, b) => b.score - a.score || a.p.id - b.p.id);

  const exploring = answers.career_paths.includes("exploring");
  const perPath = new Map<CareerPathId, number>();
  const main: Profile[] = [];
  for (const { p } of ranked) {
    if (main.length >= size - wild.length) break;
    if (exploring) {
      const path = pathOf(p);
      const n = perPath.get(path) ?? 0;
      if (n >= EXPLORING_PATH_CAP) continue;
      perPath.set(path, n + 1);
    }
    main.push(p);
  }
  // Few career paths left (e.g. after freshness filtering): top up from the
  // profiles the cap skipped, in ranked order, rather than send a short list.
  if (main.length < size - wild.length) {
    const picked = new Set(main.map((p) => p.id));
    const skipped = ranked.filter((s) => !picked.has(s.p.id)).map((s) => s.p);
    main.push(...skipped.slice(0, size - wild.length - main.length));
  }
  return { main, wild: wild.map((s) => s.p) };
}
