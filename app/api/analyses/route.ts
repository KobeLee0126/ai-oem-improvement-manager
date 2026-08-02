import { env } from "cloudflare:workers";
import type { OemAnalysis } from "@/lib/oem-analysis";

export const runtime = "edge";
type AppEnv = { DB?: D1Database; OPENAI_API_KEY?: string; OPENAI_MODEL?: string };

export async function GET() {
  const runtimeEnv = env as unknown as AppEnv;
  if (!runtimeEnv.DB) return Response.json({ analyses: [], aiConfigured: Boolean(runtimeEnv.OPENAI_API_KEY), model: runtimeEnv.OPENAI_MODEL || "gpt-5.6-terra" });
  await runtimeEnv.DB.prepare(`CREATE TABLE IF NOT EXISTS analyses (
    id TEXT PRIMARY KEY,
    file_name TEXT NOT NULL,
    file_type TEXT NOT NULL,
    mode TEXT NOT NULL,
    health_score INTEGER NOT NULL,
    summary TEXT NOT NULL,
    result_json TEXT NOT NULL,
    created_at TEXT NOT NULL
  )`).run();
  const rows = await runtimeEnv.DB.prepare("SELECT result_json FROM analyses ORDER BY created_at DESC LIMIT 30").all<{ result_json: string }>();
  const analyses = rows.results.flatMap(row => {
    try { return [JSON.parse(row.result_json) as OemAnalysis]; } catch { return []; }
  });
  return Response.json({ analyses, aiConfigured: Boolean(runtimeEnv.OPENAI_API_KEY), model: runtimeEnv.OPENAI_MODEL || "gpt-5.6-terra" });
}
