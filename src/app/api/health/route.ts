import { getDb, hasDb } from "@/lib/db";
export const dynamic = "force-dynamic";
/** For uptime checks and Render's health check. */
export async function GET() {
  if (!hasDb()) return Response.json({ ok: true, database: "not connected" });
  try {
    await (await getDb()).command({ ping: 1 });
    return Response.json({ ok: true, database: "ok" });
  } catch {
    return Response.json({ ok: false, database: "error" }, { status: 503 });
  }
}
