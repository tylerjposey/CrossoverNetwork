import type { ProviderRequest } from "../src/lib/matchmaking/provider";
import type { MatchmakingResult } from "../src/lib/matchmaking/validate";

type VisitorProfile = NonNullable<MatchmakingResult["visitor_profile"]>;
export type SentProfile = {
  id: number; first_name: string; school: string; major: string; year: string;
  career_goals: string; interests: string[]; ask_me_about: string; career_path: string;
};

/** Reverses taggedData: the JSON inside `<tag>` of a provider request's user text. */
export function sentTag<T = unknown>(request: Pick<ProviderRequest, "user">, tag: string): T {
  const found = new RegExp(`<${tag}>\\n([\\s\\S]*?)\\n</${tag}>`).exec(request.user);
  if (!found) throw new Error(`No <${tag}> in request`);
  return JSON.parse(found[1]!.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&"));
}

export const sentProfiles = (request: Pick<ProviderRequest, "user">) => sentTag<SentProfile[]>(request, "profiles");

/** A valid fixture deck from the first 10 profiles actually sent; the wildcard is the last of them. */
export function fixtureDeck(request: Pick<ProviderRequest, "user">, visitor: VisitorProfile): string {
  const picks = sentProfiles(request).slice(0, 10);
  if (picks.length < 10) throw new Error(`Only ${picks.length} profiles sent`);
  const wildcard = picks[picks.length - 1]!;
  return JSON.stringify({
    visitor_profile: visitor,
    matches: picks.map((p, i) => ({
      profile_id: p.id, match_score: 95 - i * 3,
      why_connect: `Your goals connect with ${p.first_name}'s work in ${p.major}`,
      icebreaker: `Hi ${p.first_name}, I'd love to hear about your path in ${p.major}`,
    })),
    career_tip: { field: wildcard.major, reason: "See how a different field approaches similar problems", profile_id: wildcard.id },
    insufficient_input: false, reason: null,
  });
}
