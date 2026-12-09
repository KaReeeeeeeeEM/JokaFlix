import { NextResponse } from "next/server";
import { getAdminUser } from "../../../../lib/admin";
import { ensureAppSchemaOnce, query } from "../../../../lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  const admin = await getAdminUser();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  await ensureAppSchemaOnce();
  const result = await query(`select f.id, f.rating, f.review, f.created_at, coalesce(u.username, u.name, u.email, 'Former member') as user_label, u.email from user_feedback f left join "user" u on u.id = f.user_id order by f.created_at desc limit 500`);
  return NextResponse.json({ feedback: result.rows }, { headers: { "Cache-Control": "no-store" } });
}
