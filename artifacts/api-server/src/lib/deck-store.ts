import type { Pool, PoolClient } from "pg";
import { GetCrossoverStateResponse } from "@workspace/api-zod";
import { MatchmakingStore } from "./matchmaking/store";
import { resultSchema, type MatchmakingResult } from "./matchmaking/validate";
import { minimizeVisitorProfile } from "./matchmaking/input";
import { VISITOR_HOURLY_AI_CAP } from "./matchmaking/config";
import { deckView, parseFilter, available, type DeckFilter, type FilterPerson, type Visitor } from "./deck-filter";

export class DeckActionError extends Error {
  constructor(readonly status: number, readonly code: "invalid_action" | "stale_deck" | "super_limit" | "confirm_profile", message: string) {
    super(message);
  }
}
export function deckOrder(deck: MatchmakingResult): number[] {
  const ids = deck.matches.map((m) => m.profile_id);
  const wildcard = deck.career_tip?.profile_id;
  if (wildcard === undefined || !ids.includes(wildcard)) return ids;
  const rest = ids.filter((id) => id !== wildcard);
  rest.splice(Math.min(5, rest.length), 0, wildcard);
  return rest;
}

type Queryable = Pick<Pool, "query">;
const answersSchema = GetCrossoverStateResponse.shape.answers;
function visitorOf(session: Record<string, unknown>, deck: MatchmakingResult | null): Visitor | null {
  const parsed = resultSchema.shape.visitor_profile.safeParse(
    session.edited_profile ?? session.visitor_profile ?? deck?.visitor_profile ?? null,
  );
  return parsed.success && parsed.data ? minimizeVisitorProfile(parsed.data) : null;
}
// The single source of the (possibly filtered) card order for state AND swipes.
async function viewFor(database: Queryable, session: Record<string, unknown>, deck: MatchmakingResult, deckId: string,
  swiped: Set<number>, requested: DeckFilter = parseFilter(session.deck_filter, deckId)) {
  const order = deckOrder(deck);
  const { rows } = await database.query<FilterPerson>(
    "SELECT id,school,major,interests,career_goals FROM profiles WHERE id=ANY($1::int[])", [order],
  );
  return { order, ...deckView(order, requested, visitorOf(session, deck), rows, swiped) };
}
export class DeckStore extends MatchmakingStore {
  async state(sessionId: string, database: Queryable = this.database) {
    const { rows } = await database.query("SELECT data FROM sessions WHERE id=$1", [sessionId]);
    if (!rows[0]) throw new Error("Anonymous session missing");
    const session = rows[0].data as Record<string, unknown>;
    const parsed = resultSchema.safeParse(session.deck);
    const deck = parsed.success ? {
      ...parsed.data,
      visitor_profile: parsed.data.visitor_profile ? minimizeVisitorProfile(parsed.data.visitor_profile) : null,
    } : null;
    const deckId = typeof session.deck_id === "string" && deck ? session.deck_id : null;
    const profile = visitorOf(session, deck);
    const { rows: swipes } = await database.query(
      "SELECT id,profile_id,direction,created_at,match_snapshot FROM swipes WHERE session_id=$1 AND deck_id=$2 ORDER BY id",
      [sessionId, deckId],
    );
    const { rows: reservations } = await database.query(
      "SELECT COUNT(*)::int AS used FROM ai_requests WHERE session_id=$1 AND created_at > clock_timestamp()-interval '1 hour'",
      [sessionId],
    );
    const connected = swipes.filter((s) => s.direction !== "left");
    const { rows: people } = connected.length ? await database.query(
      "SELECT id,interests FROM profiles WHERE id=ANY($1::int[])", [connected.map((s) => s.profile_id)],
    ) : { rows: [] };
    const shared = new Map<string, { label: string; count: number }>();
    for (const swipe of connected) {
      const visitorInterests = new Set<string>(
        (swipe.match_snapshot?.visitor_profile?.interests ?? []).map((s: string) => s.trim().toLowerCase()),
      );
      const person = people.find((p) => p.id === swipe.profile_id);
      for (const label of (person?.interests ?? []) as string[]) {
        const key = label.trim().toLowerCase();
        if (!visitorInterests.has(key)) continue;
        const existing = shared.get(key);
        shared.set(key, { label, count: (existing?.count ?? 0) + 1 });
      }
    }
    const view = deck && deckId ? await viewFor(database, session, deck, deckId, new Set(swipes.map((s) => s.profile_id))) : null;
    const top = [...shared.values()].sort((a, b) => b.count - a.count || a.label.localeCompare(b.label))[0];
    return GetCrossoverStateResponse.parse({
      input_text: typeof session.input_text === "string" ? session.input_text : "",
      answers: answersSchema.safeParse(session.answers ?? null).data ?? null,
      remaining_builds: Math.max(0, VISITOR_HOURLY_AI_CAP - reservations[0].used),
      deck_id: deckId, deck, visitor_profile: profile,
      profile_confirmed: !!deckId && session.profile_confirmed_deck_id === deckId,
      deck_order: deck ? deckOrder(deck) : [],
      swipes: swipes.map((row) => ({
        id: row.id, profile_id: row.profile_id, direction: row.direction, created_at: row.created_at.toISOString(),
      })),
      super_connects_left: Math.max(0, 3 - swipes.filter((s) => s.direction === "super").length),
      deck_summary: { connections_made: connected.length, top_shared_interest: top?.label ?? null },
      deck_filter: view?.filter ?? "all",
      visible_order: view?.visible ?? [],
      filter_options: view?.options ?? [],
    });
  }

  // Every action locks the session row, so multiple tabs/instances cannot
  // advance the same card twice, spend a fourth Super, or undo the wrong card.
  private async change(sessionId: string, deckId: string, action: (client: PoolClient, session: Record<string, unknown>, deck: MatchmakingResult) => Promise<void>) {
    const client = await this.database.connect();
    try {
      await client.query("BEGIN");
      const { rows } = await client.query("SELECT data FROM sessions WHERE id=$1 FOR UPDATE", [sessionId]);
      const session = rows[0]?.data as Record<string, unknown> | undefined;
      const parsed = resultSchema.safeParse(session?.deck);
      if (!session || session.deck_id !== deckId || !parsed.success || parsed.data.insufficient_input) {
        throw new DeckActionError(409, "stale_deck", "Your deck changed. Refresh to pick up where you left off.");
      }
      await action(client, session, parsed.data);
      const state = await this.state(sessionId, client);
      await client.query("COMMIT");
      return state;
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  }

  async edit(sessionId: string, deckId: string, profile: NonNullable<MatchmakingResult["visitor_profile"]>) {
    const clean = {
      first_name: null,
      school: profile.school?.trim() || null,
      major: profile.major?.trim() || null,
      year: null,
      career_goals: profile.career_goals.trim(),
      interests: [...new Set(profile.interests.map((s) => s.trim()).filter(Boolean))],
    };
    return this.change(sessionId, deckId, async (client) => {
      await client.query("UPDATE sessions SET data=data || $2::jsonb WHERE id=$1",
        [sessionId, JSON.stringify({ edited_profile: clean, visitor_profile: clean })]);
    });
  }

  async confirm(sessionId: string, deckId: string) {
    return this.change(sessionId, deckId, async (client) => {
      await client.query("UPDATE sessions SET data=data || $2::jsonb WHERE id=$1",
        [sessionId, JSON.stringify({ profile_confirmed_deck_id: deckId })]);
    });
  }

  async swipe(sessionId: string, deckId: string, profileId: number, direction: "left" | "right" | "super") {
    return this.change(sessionId, deckId, async (client, session, deck) => {
      if (session.profile_confirmed_deck_id !== deckId) {
        throw new DeckActionError(409, "confirm_profile", "Review your profile card before swiping.");
      }
      const { rows } = await client.query(
        "SELECT id,profile_id,direction FROM swipes WHERE session_id=$1 AND deck_id=$2 ORDER BY id", [sessionId, deckId],
      );
      const previous = rows.find((s) => s.profile_id === profileId);
      if (previous?.direction === direction) return; // Safe replay after a lost response.
      const view = await viewFor(client, session, deck, deckId, new Set(rows.map((s) => s.profile_id)));
      const next = view.visible.find((id) => !rows.some((s) => s.profile_id === id));
      if (next !== profileId || previous) {
        throw new DeckActionError(409, "invalid_action", "That card has already changed. Refresh your deck and try again.");
      }
      if (direction === "super" && rows.filter((s) => s.direction === "super").length >= 3) {
        throw new DeckActionError(409, "super_limit", "You've used all 3 Super Connects in this deck.");
      }
      const match = deck.matches.find((m) => m.profile_id === profileId)!;
      await client.query(
        "INSERT INTO swipes(session_id,deck_id,profile_id,direction,match_snapshot) VALUES($1,$2,$3,$4,$5)",
        [sessionId, deckId, profileId, direction, JSON.stringify({
          ...match, visitor_profile: visitorOf(session, deck),
        })],
      );
    });
  }

  // Filters never touch swipes: they only choose which unswiped card is next.
  async setFilter(sessionId: string, deckId: string, filter: DeckFilter) {
    return this.change(sessionId, deckId, async (client, session, deck) => {
      if (!available(filter, visitorOf(session, deck))) {
        throw new DeckActionError(400, "invalid_action", "That filter needs a little more on your card. Add it under My card.");
      }
      await client.query("UPDATE sessions SET data=data || $2::jsonb WHERE id=$1",
        [sessionId, JSON.stringify({ deck_filter: { deck_id: deckId, filter } })]);
    });
  }

  async undo(sessionId: string, deckId: string, swipeId: number) {
    return this.change(sessionId, deckId, async (client, session, deck) => {
      const { rows } = await client.query(
        "SELECT id,profile_id FROM swipes WHERE session_id=$1 AND deck_id=$2 ORDER BY id DESC LIMIT 1", [sessionId, deckId],
      );
      if (rows[0]?.id !== swipeId) {
        throw new DeckActionError(409, "invalid_action", "Your last swipe changed. Refresh your deck before undoing.");
      }
      await client.query("DELETE FROM swipes WHERE id=$1 AND session_id=$2 AND deck_id=$3", [swipeId, sessionId, deckId]);
      // The restored card must be visible again; if the active filter hides it,
      // fall back to the whole deck in the same transaction.
      const view = await viewFor(client, session, deck, deckId, new Set());
      if (!view.visible.includes(rows[0].profile_id)) {
        await client.query("UPDATE sessions SET data=data || $2::jsonb WHERE id=$1",
          [sessionId, JSON.stringify({ deck_filter: { deck_id: deckId, filter: "all" } })]);
      }
    });
  }
}
