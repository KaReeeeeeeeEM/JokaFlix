import { NextResponse } from "next/server";
import { requireUser } from "../../../../lib/server-session";
import { ensurePushSchema } from "../../../../lib/firebase-push-server";
import { query } from "../../../../lib/db";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET() {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Login required" }, { status: 401 });
  await ensurePushSchema();
  const result = await query<{ releases_enabled: boolean; holidays_enabled: boolean; release_emails_enabled: boolean; subscribed: boolean }>(`select coalesce(p.releases_enabled,true) releases_enabled, coalesce(p.holidays_enabled,true) holidays_enabled, coalesce(p.release_emails_enabled,false) release_emails_enabled, exists(select 1 from user_push_subscriptions s where s.user_id=$1) subscribed from (select 1) x left join user_notification_preferences p on p.user_id=$1`, [user.id]);
  return NextResponse.json(result.rows[0] || { releases_enabled: true, holidays_enabled: true, release_emails_enabled: false, subscribed: false });
}

export async function PUT(request: Request) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Login required" }, { status: 401 });
  const body = await request.json().catch(() => ({}));
  await ensurePushSchema();
  const result = await query(`insert into user_notification_preferences (user_id,releases_enabled,holidays_enabled,release_emails_enabled) values ($1,$2,$3,$4) on conflict (user_id) do update set releases_enabled=excluded.releases_enabled, holidays_enabled=excluded.holidays_enabled, release_emails_enabled=excluded.release_emails_enabled, updated_at=now() returning releases_enabled, holidays_enabled, release_emails_enabled`, [user.id, body.releasesEnabled !== false, body.holidaysEnabled !== false, body.releaseEmailsEnabled === true]);
  return NextResponse.json(result.rows[0]);
}
