import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import pg from "pg";
import { pool } from "@workspace/db";
import { deleteVisitorData } from "../src/lib/delete-visitor-data";
import { MatchmakingStore } from "../src/lib/matchmaking/store";

const schema = `crossover_privacy_${randomUUID().replaceAll("-", "")}`;
const testPool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  options: `-c search_path=${schema},public`,
});
try {
  await pool.query(`CREATE SCHEMA ${schema}`);
  for (const table of ["sessions", "usage_log", "ai_requests", "swipes"]) {
    await pool.query(`CREATE TABLE ${schema}.${table} (LIKE public.${table} INCLUDING ALL)`);
  }
  const visitor = randomUUID();
  const otherVisitor = randomUUID();
  await testPool.query("INSERT INTO sessions(id,expires_at) VALUES($1,now()+interval '1 day'),($2,now()+interval '1 day')", [visitor, otherVisitor]);
  for (const id of [visitor, otherVisitor]) {
    const rowId = id === visitor ? 810001 : 810002;
    await testPool.query("INSERT INTO usage_log(id,session_id,input_text,status) VALUES($1,$2,'private intro','success')", [rowId, id]);
    await testPool.query("INSERT INTO ai_requests(id,session_id,kind) VALUES($1,$2,'deck')", [randomUUID(), id]);
    await testPool.query(
      "INSERT INTO swipes(id,session_id,profile_id,direction) VALUES($1,$2,1,'right')",
      [rowId, id],
    );
  }

  await deleteVisitorData(testPool, visitor);
  for (const [table, ownerColumn] of [["sessions", "id"], ["usage_log", "session_id"], ["ai_requests", "session_id"], ["swipes", "session_id"]]) {
    assert.equal((await testPool.query(`SELECT COUNT(*)::int AS count FROM ${table} WHERE ${ownerColumn}=$1`, [visitor])).rows[0].count, 0, `${table} should be removed`);
    assert.equal((await testPool.query(`SELECT COUNT(*)::int AS count FROM ${table} WHERE ${ownerColumn}=$1`, [otherVisitor])).rows[0].count, 1, `${table} for another visitor must remain`);
  }
  assert.equal((await testPool.query("SELECT COUNT(*)::int AS count FROM ai_requests")).rows[0].count, 2,
    "anonymous quota reservations must remain so deletion cannot reset the global daily cap");
  assert.equal((await testPool.query("SELECT COUNT(*)::int AS count FROM ai_requests WHERE session_id NOT IN ($1,$2)", [visitor, otherVisitor])).rows[0].count, 1,
    "deleted visitor's call count should be unlinked from their session");
  const store = new MatchmakingStore(testPool);
  await assert.rejects(() => store.reserve(visitor, "deck"), /Anonymous session was deleted/);
  assert.equal(await store.log(visitor, "must not return", "success"), 0, "writes must not recreate deleted visitor history");
  await deleteVisitorData(testPool, visitor);
  console.log("Privacy deletion checks passed: visitor data removed, daily quota preserved anonymously, other visitor remains.");
} finally {
  await testPool.end();
  await pool.query(`DROP SCHEMA IF EXISTS ${schema} CASCADE`);
  await pool.end();
}
