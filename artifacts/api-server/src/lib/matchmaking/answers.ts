import type { DeckAnswers } from "@workspace/api-zod";
import { CAREER_PATHS, HOBBIES, INDUSTRIES, MIS_SYNONYMS, type CareerPathId } from "../vocab";
import { sampleProfiles } from "../sample-profiles";
import { wordPattern } from "./shortlist";

const MAX_INPUT = 1000;
const clean = (s: string | null | undefined) => (s ?? "").replace(/\s+/g, " ").trim();

/**
 * Readable "Label: value." text for the AI and its grounding check. The
 * deck's core (major, career paths, hobbies) is kept whole; when every field
 * is at its maximum, the remaining parts are truncated to stay within 1000.
 */
export function composeInputText(a: DeckAnswers): string {
  const paths = a.career_paths.map((id) => CAREER_PATHS.find((c) => c.id === id)?.label).filter(Boolean);
  const industries = a.industries.map((id) => INDUSTRIES.find((i) => i.id === id)?.label).filter(Boolean);
  // Display order, with fill priority (lower fills first).
  const parts: { label: string; value: string; priority: number }[] = [
    { label: "Name", value: clean(a.first_name), priority: 3 },
    { label: "School", value: clean(a.school), priority: 2 },
    { label: "Year", value: clean(a.year), priority: 4 },
    { label: "Major", value: clean(a.major), priority: 0 },
    { label: "Career paths", value: paths.join(", "), priority: 0 },
    { label: "Industries", value: industries.join(", "), priority: 1 },
    { label: "Hobbies", value: a.hobbies.map(clean).filter(Boolean).join(", "), priority: 0 },
    { label: "About", value: clean(a.about), priority: 5 },
  ].filter((p) => p.value);
  const fitted = new Map<(typeof parts)[number], string>();
  let room = MAX_INPUT;
  for (const part of [...parts].sort((x, y) => x.priority - y.priority)) {
    const sep = fitted.size ? 1 : 0;
    const full = `${part.label}: ${part.value}.`;
    if (sep + full.length <= room) {
      fitted.set(part, full);
      room -= sep + full.length;
    } else if (room - sep - part.label.length - 4 > 0) {
      // "Label: " + truncated value + "…" (no period, it is cut short)
      const keep = room - sep - part.label.length - 3;
      fitted.set(part, `${part.label}: ${part.value.slice(0, keep).trimEnd()}…`);
      room = 0;
    }
  }
  return parts.filter((p) => fitted.has(p)).map((p) => fitted.get(p)).join(" ");
}

const MAJOR_ALIASES: [string, string][] = [["management information systems", "MIS"], ...MIS_SYNONYMS.map((s): [string, string] => [s, "MIS"])];
const majorTerms: [RegExp, string][] = [
  ...[...new Set(sampleProfiles.map((p) => p.major))].map((m): [string, string] => [m, m]),
  ...MAJOR_ALIASES,
].sort((a, b) => b[0].length - a[0].length || a[0].localeCompare(b[0]))
  .map(([term, major]) => [wordPattern([term]), major]);
type Terms<T> = { terms: string[]; value: T }[];
/**
 * Vocabulary values whose terms appear as whole words, longest term first;
 * a matched span is masked so "UX research & design" does not also count
 * as "Research" or "Design". Results keep vocabulary order.
 */
function collect<T>(text: string, vocab: Terms<T>, max: number): T[] {
  let rest = text;
  const hits = new Set<number>();
  const flat = vocab.flatMap(({ terms }, i) => terms.map((term) => ({ term, i })))
    .sort((a, b) => b.term.length - a.term.length);
  for (const { term, i } of flat) {
    const re = new RegExp(wordPattern([term]).source, "giu");
    if (re.test(rest)) { hits.add(i); rest = rest.replace(re, " "); }
  }
  return [...hits].sort((a, b) => a - b).map((i) => vocab[i].value).slice(0, max);
}
const hobbyTerms: Terms<string> = HOBBIES.map((h) => ({ terms: [h], value: h }));
const pathTerms: Terms<CareerPathId> = CAREER_PATHS.map((c) => ({ terms: [c.label, c.id.replaceAll("_", " ")], value: c.id }));
const industryTerms: Terms<string> = INDUSTRIES.map((i) => ({ terms: [i.label, i.id.replaceAll("_", " ")], value: i.id }));

/** Best-effort structured answers for legacy text-only builds. */
export function answersFromText(text: string): DeckAnswers {
  const career_paths = collect(text, pathTerms, 6);
  return {
    major: majorTerms.find(([re]) => re.test(text))?.[1] ?? "",
    career_paths: career_paths.length ? career_paths : ["exploring"],
    industries: collect(text, industryTerms, 6),
    hobbies: collect(text, hobbyTerms, 8),
    first_name: null, school: null, year: null, about: null,
  };
}
