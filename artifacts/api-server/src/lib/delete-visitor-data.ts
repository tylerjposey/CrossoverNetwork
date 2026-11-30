import type { Pool } from "pg";
import { randomUUID } from "node:crypto";

/**
 * Erase only records owned by one anonymous visitor. The session lock also
 * serializes with AI reservations and usage-log writes for that visitor.
 */
export async function deleteVisitorData(database: Pick<Pool, "connect">, sessionId: string): Promise<void> {
  const client = await database.connect();
  try {
    await client.query("BEGIN");
    const { rows } = await client.query("SELECT id FROM sessions WHERE id=$1 FOR UPDATE", [sessionId]);
    if (rows[0]) {
      // Keep the unlinked request count so deleting personal data cannot reset
      // the global daily AI-call cap. The replacement UUID cannot resume a session.
      await client.query("UPDATE ai_requests SET session_id=$2 WHERE session_id=$1", [sessionId, randomUUID()]);
      await client.query("DELETE FROM usage_log WHERE session_id=$1", [sessionId]);
      await client.query("DELETE FROM swipes WHERE session_id=$1", [sessionId]);
      await client.query("DELETE FROM sessions WHERE id=$1", [sessionId]);
    }
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}
