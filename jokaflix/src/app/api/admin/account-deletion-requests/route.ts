import { NextResponse } from "next/server";
import { getAdminUser } from "../../../../lib/admin";
import { ensureAppSchemaOnce, query } from "../../../../lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!await getAdminUser()) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  await ensureAppSchemaOnce();
  const result = await query(`select r.id, r.reason, r.status, r.created_at, r.updated_at, coalesce(u.username, u.name, u.email, 'Member') as user_label, u.email from account_deletion_requests r join "user" u on u.id = r.user_id order by r.created_at desc limit 500`);
  return NextResponse.json({ requests: result.rows }, { headers: { "Cache-Control": "no-store" } });
}

export async function PATCH(request: Request) {
  if (!await getAdminUser()) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const body = await request.json().catch(() => ({}));
  const id = typeof body.id === "string" ? body.id : "";
  const status = typeof body.status === "string" ? body.status : "";
  if (!id || !["reviewing", "completed", "cancelled"].includes(status)) {
    return NextResponse.json({ error: "Choose a valid request and status." }, { status: 400 });
  }
  await ensureAppSchemaOnce();
  const result = await query(
    `update account_deletion_requests set status = $2, updated_at = now() where id = $1 and status in ('pending', 'reviewing') returning id`,
    [id, status],
  );
  if (!result.rows.length) return NextResponse.json({ error: "This request is no longer open." }, { status: 409 });
  return NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
}
