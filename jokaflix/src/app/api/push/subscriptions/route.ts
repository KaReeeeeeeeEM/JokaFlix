import { NextResponse } from "next/server";
import { requireUser } from "../../../../lib/server-session";
import { ensurePushSchema } from "../../../../lib/firebase-push-server";
import { query } from "../../../../lib/db";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(request: Request) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Sign in to enable push notifications" }, { status: 401 });
  const body = await request.json().catch(() => ({}));
  const token = typeof body.token === "string" ? body.token.trim() : "";
  if (token.length < 32 || token.length > 4096) return NextResponse.json({ error: "Invalid push subscription" }, { status: 400 });
  await ensurePushSchema();
  if (body.check === true) {
    const result = await query(`select 1 from user_push_subscriptions where user_id=$1 and token=$2`, [user.id, token]);
    return NextResponse.json({ subscribed: result.rows.length > 0 });
  }
  await query(`insert into user_push_subscriptions (user_id, token, device_label) values ($1,$2,$3) on conflict (token) do update set user_id=excluded.user_id, device_label=excluded.device_label, updated_at=now()`, [user.id, token, typeof body.deviceLabel === "string" ? body.deviceLabel.slice(0,100) : null]);
  await query(`insert into user_notification_preferences (user_id) values ($1) on conflict (user_id) do nothing`, [user.id]);
  return NextResponse.json({ subscribed: true });
}

export async function DELETE(request: Request) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Sign in to manage push notifications" }, { status: 401 });
  const body = await request.json().catch(() => ({}));
  const token = typeof body.token === "string" ? body.token.trim() : "";
  await ensurePushSchema();
  if (token) await query(`delete from user_push_subscriptions where user_id=$1 and token=$2`, [user.id, token]);
  else await query(`delete from user_push_subscriptions where user_id=$1`, [user.id]);
  return NextResponse.json({ subscribed: false });
}
