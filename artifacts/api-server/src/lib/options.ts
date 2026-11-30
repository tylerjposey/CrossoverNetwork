import type { Profile } from "@workspace/db";
import type { CrossoverOptions } from "@workspace/api-zod";
import { CAREER_PATHS, HOBBIES, INDUSTRIES } from "./vocab";

/** Choices for the start-page questions; majors come from the live roster. */
export function buildOptions(people: Pick<Profile, "major">[]): CrossoverOptions {
  return {
    career_paths: CAREER_PATHS.map(({ id, label, description }) => ({ id, label, description })),
    industries: INDUSTRIES.map(({ id, label }) => ({ id, label })),
    hobbies: [...HOBBIES],
    majors: [...new Set(people.map((p) => p.major))].sort(),
  };
}
