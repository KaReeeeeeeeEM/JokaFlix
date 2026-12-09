import { NextResponse } from "next/server";
import { getAdminUser } from "../../../../lib/admin";
import { ensureAppSchemaOnce, query } from "../../../../lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!await getAdminUser()) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  await ensureAppSchemaOnce();
  const result = await query<{ day: string; actions: number }>(`select to_char(date_trunc('day', created_at), 'YYYY-MM-DD') as day, count(*)::int as actions from analytics_events where created_at >= now() - interval '1 year' group by 1 order by 1`);
  return NextResponse.json({ activity: result.rows }, { headers: { "Cache-Control": "no-store" } });
}
