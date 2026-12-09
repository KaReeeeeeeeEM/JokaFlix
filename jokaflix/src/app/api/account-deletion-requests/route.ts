import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { ensureAppSchemaOnce, query } from "../../../lib/db";
import { requireUser } from "../../../lib/server-session";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  await ensureAppSchemaOnce();
  const result = await query(`select status, created_at from account_deletion_requests where user_id = $1 order by created_at desc limit 1`, [user.id]);
  return NextResponse.json({ request: result.rows[0] || null }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Sign in to request account deletion." }, { status: 401 });
  const body = await request.json().catch(() => ({}));
  const reason = typeof body.reason === "string" ? body.reason.trim().slice(0, 1000) : "";
  await ensureAppSchemaOnce();
  const existing = await query(`select id from account_deletion_requests where user_id = $1 and status in ('pending', 'reviewing') limit 1`, [user.id]);
  if (existing.rows.length) return NextResponse.json({ error: "You already have an open deletion request." }, { status: 409 });
  await query(`insert into account_deletion_requests (id, user_id, reason) values ($1, $2, $3)`, [randomUUID(), user.id, reason || null]);
  return NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
}
