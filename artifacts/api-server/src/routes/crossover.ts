import { Router, type IRouter } from "express";
import { db, pool, profiles, usageLog, desc } from "@workspace/db";
import { GetCrossoverHistoryResponse, GetCrossoverOptionsResponse, GetCrossoverProfilesResponse } from "@workspace/api-zod";
import { buildOptions } from "../lib/options";
import { withCareerPath } from "../lib/sample-profiles";
import { anonymousSession, parseSessionCookie } from "../middlewares/anonymous-session";
import { redactText, redactValue } from "../lib/redact";
import { deleteVisitorData } from "../lib/delete-visitor-data";
import crossoverAiRouter from "./crossover-ai";
import crossoverDeckRouter from "./crossover-deck";

const router: IRouter = Router();
router.use("/crossover", parseSessionCookie, anonymousSession);
router.use(crossoverAiRouter);
router.use(crossoverDeckRouter);
router.delete("/crossover/data", async (req, res): Promise<void> => {
  await deleteVisitorData(pool, res.locals.sessionId as string);
  res.clearCookie("crossover_session", {
    httpOnly: true, sameSite: "lax", secure: req.secure || process.env.NODE_ENV === "production", path: "/",
  });
  res.sendStatus(204);
});
router.get("/crossover/profiles", async (_req, res): Promise<void> => {
  const people = await db.select().from(profiles).orderBy(profiles.id);
  res.json(GetCrossoverProfilesResponse.parse(people.map(withCareerPath)));
});
router.get("/crossover/options", async (_req, res): Promise<void> => {
  res.json(GetCrossoverOptionsResponse.parse(buildOptions(await db.select().from(profiles))));
});
router.get("/crossover/history", async (_req, res): Promise<void> => {
  const [logs, people] = await Promise.all([
    db.select().from(usageLog).orderBy(desc(usageLog.created_at), desc(usageLog.id)),
    db.select().from(profiles),
  ]);
  const names = new Map(people.map((p) => [p.id, p.first_name]));
  const records = logs.map((row) => {
    const output = redactValue(row.ai_output) as Record<string, unknown> | null;
    if (output?.visitor_profile && typeof output.visitor_profile === "object") {
      const visitor = output.visitor_profile as Record<string, unknown>;
      visitor.first_name = null;
      visitor.year = null;
    }
    const matches = Array.isArray(output?.matches) ? output.matches : [];
    const tip = output?.career_tip;
    const reason = tip && typeof tip === "object" && "reason" in tip ? String(tip.reason) : "";
    return {
      id: row.id, input_text: redactText(row.input_text),
      status: row.status, is_sample: row.is_sample,
      is_yours: !row.is_sample && row.session_id === res.locals.sessionId,
      created_at: row.created_at.toISOString(),
      top_matches: matches.slice(0, 3).map((m: unknown) => {
        const id = m && typeof m === "object" && "profile_id" in m ? Number(m.profile_id) : NaN;
        return redactText(names.get(id) ?? "Unavailable profile");
      }),
      career_tip: redactText(reason),
      output_json: output ? JSON.stringify(output, null, 2) : "",
    };
  });
  res.json(GetCrossoverHistoryResponse.parse({
    records, total: logs.length, sample_count: logs.filter((l) => l.is_sample).length,
    profile_count: people.length, school_count: new Set(people.map((p) => p.school)).size,
  }));
});
export default router;
