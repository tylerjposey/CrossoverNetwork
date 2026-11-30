import type { DeckAnswers, VisitorState } from '@workspace/api-client-react';

export const ABOUT_MAX = 280;
export const HOBBY_MAX = 8;
export const HOBBY_CHARS = 40;
export const CAREER_MAX = 6;
export const INDUSTRY_MAX = 6;

export function emptyAnswers(): DeckAnswers {
  return { major: '', career_paths: [], industries: [], hobbies: [], first_name: null, school: null, year: null, about: null };
}

/** Saved structured answers if present; otherwise carry legacy free text into `about`. */
export function answersFromState(state: Pick<VisitorState, 'answers' | 'input_text'>): DeckAnswers {
  if (state.answers) return state.answers;
  return { ...emptyAnswers(), about: (state.input_text ?? '').slice(0, ABOUT_MAX) || null };
}

export function canBuild(a: DeckAnswers): boolean {
  return a.major.trim().length > 0 && a.career_paths.length > 0 && a.hobbies.length > 0;
}

/** Removes `value` if selected, otherwise appends it unless the list is already at `max`. */
export function toggle<T>(list: T[], value: T, max: number): T[] {
  if (list.includes(value)) return list.filter((v) => v !== value);
  return list.length >= max ? list : [...list, value];
}

/**
 * Adds a typed-in entry: trimmed, single-spaced, capped at 40 chars, case-insensitively unique.
 * An entry matching one of `presets` (case-insensitively) adds that preset, in its casing.
 */
export function addOther(list: string[], raw: string, max = HOBBY_MAX, presets: readonly string[] = []): string[] {
  const typed = raw.trim().replace(/\s+/g, ' ').slice(0, HOBBY_CHARS).trim();
  if (!typed || list.length >= max) return list;
  const lower = typed.toLowerCase();
  if (list.some((v) => v.toLowerCase() === lower)) return list;
  return [...list, presets.find((p) => p.toLowerCase() === lower) ?? typed];
}

const optional = (v: string | null | undefined) => (v ?? '').trim() || null;

/** The body sent to POST /crossover/deck: trimmed, with blank optional fields as null. */
export function toAnswersPayload(a: DeckAnswers): DeckAnswers {
  return {
    major: a.major.trim(),
    career_paths: a.career_paths,
    industries: a.industries,
    hobbies: a.hobbies,
    first_name: null, // not collected (privacy audit)
    school: optional(a.school),
    year: null, // not collected (privacy audit)
    about: optional(a.about),
  };
}
