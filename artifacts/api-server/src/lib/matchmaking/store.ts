import { randomUUID } from "node:crypto";
import type { Pool } from "pg";
import { pool } from "@workspace/db";
import { GLOBAL_DAILY_AI_CAP, VISITOR_HOURLY_AI_CAP } from "./config";

export type Reservation = { allowed: true; id: string } | { allowed: false; reason: "global_limit" | "visitor_limit" };

export class MatchmakingStore {
  constructor(readonly database: Pool = pool, readonly dailyCap = GLOBAL_DAILY_AI_CAP) {}

  async remaining(sessionId: string): Promise<number> {
    const { rows } = await this.database.query(
      "SELECT COUNT(*)::int AS used FROM ai_requests WHERE session_id = $1 AND created_at > clock_timestamp() - INTERVAL '1 hour'",
      [sessionId],
    );
    return Math.max(0, VISITOR_HOURLY_AI_CAP - rows[0].used);
  }

  async reserve(sessionId: string, kind: "deck" | "rewrite" | "reply"): Promise<Reservation> {
    const client = await this.database.connect();
    try {
      await client.query("BEGIN");
      // Global first: all instances serialize only the short quota reservation,
      // never the model call. A fixed lock also makes midnight rollover safe.
      await client.query("SELECT pg_advisory_xact_lock(87309122)");
      const { rows: sessions } = await client.query("SELECT id FROM sessions WHERE id=$1 FOR UPDATE", [sessionId]);
      if (!sessions[0]) throw new Error("Anonymous session was deleted");
      const { rows: clock } = await client.query("SELECT clock_timestamp() AS instant");
      const instant = clock[0].instant as Date;
      const { rows: global } = await client.query(
        `SELECT COUNT(*)::int AS used FROM ai_requests
         WHERE created_at >= (date_trunc('day', $1::timestamptz AT TIME ZONE 'UTC') AT TIME ZONE 'UTC')
           AND created_at < (date_trunc('day', $1::timestamptz AT TIME ZONE 'UTC') AT TIME ZONE 'UTC') + INTERVAL '24 hours'`,
        [instant],
      );
      if (global[0].used >= this.dailyCap) {
        await client.query("COMMIT");
        return { allowed: false, reason: "global_limit" };
      }
      const { rows: visitor } = await client.query(
        "SELECT COUNT(*)::int AS used FROM ai_requests WHERE session_id = $1 AND created_at > $2::timestamptz - INTERVAL '1 hour'", [sessionId, instant],
      );
      if (visitor[0].used >= VISITOR_HOURLY_AI_CAP) {
        await client.query("COMMIT");
        return { allowed: false, reason: "visitor_limit" };
      }
      const id = randomUUID();
      await client.query("INSERT INTO ai_requests (id, session_id, kind, created_at) VALUES ($1, $2, $3, $4)", [id, sessionId, kind, instant]);
      await client.query("COMMIT");
      return { allowed: true, id };
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  }

  async log(sessionId: string, text: string, status: "success" | "error" | "rate_limited" | "invalid_input", output: unknown = null): Promise<number> {
    const client = await this.database.connect();
    try {
      await client.query("BEGIN");
      const { rows: sessions } = await client.query("SELECT id FROM sessions WHERE id=$1 FOR UPDATE", [sessionId]);
      if (!sessions[0]) {
        await client.query("COMMIT");
        return 0;
      }
      const { rows } = await client.query(
        "INSERT INTO usage_log (session_id,input_text,status,ai_output,is_sample) VALUES ($1,$2,$3,$4,false) RETURNING id",
        [sessionId, text, status, output === null ? null : JSON.stringify(output)],
      );
      await client.query("COMMIT");
      return rows[0].id;
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  }

  /** Everyone this visitor swiped on, across all decks. Connected on any deck wins over passed. */
  async seenProfiles(sessionId: string): Promise<{ passed: Set<number>; connected: Set<number> }> {
    const { rows } = await this.database.query<{ profile_id: number; connected: boolean }>(
      "SELECT profile_id, bool_or(direction <> 'left') AS connected FROM swipes WHERE session_id=$1 GROUP BY profile_id",
      [sessionId],
    );
    return {
      passed: new Set(rows.filter((r) => !r.connected).map((r) => r.profile_id)),
      connected: new Set(rows.filter((r) => r.connected).map((r) => r.profile_id)),
    };
  }

  async session(sessionId: string): Promise<Record<string, unknown>> {
    const { rows } = await this.database.query("SELECT data FROM sessions WHERE id=$1", [sessionId]);
    if (!rows[0]) throw new Error("Anonymous session missing");
    return rows[0].data;
  }

  async saveSession(sessionId: string, patch: Record<string, unknown>): Promise<void> {
    const { rowCount } = await this.database.query(
      "UPDATE sessions SET data = data || $2::jsonb WHERE id=$1", [sessionId, JSON.stringify(patch)],
    );
    if (!rowCount) throw new Error("Anonymous session was deleted");
  }
}
