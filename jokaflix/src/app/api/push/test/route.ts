import { NextResponse } from "next/server";
import { requireUser } from "../../../../lib/server-session";
import { ensurePushSchema, sendPush } from "../../../../lib/firebase-push-server";
import { query } from "../../../../lib/db";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(request: Request) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Sign in to preview a push notification." }, { status: 401 });
  const origin = request.headers.get("origin");
  if (origin) {
    const requestUrl = new URL(request.url);
    const forwardedHost = request.headers.get("x-forwarded-host") || request.headers.get("host");
    const forwardedProto = request.headers.get("x-forwarded-proto") || requestUrl.protocol.slice(0, -1);
    const hostOrigin = forwardedHost ? `${forwardedProto}://${forwardedHost}` : requestUrl.origin;
    if (origin !== requestUrl.origin && origin !== hostOrigin) return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }
  const body = await request.json().catch(() => ({}));
  const token = typeof body.token === "string" ? body.token.trim() : "";
  if (token.length < 32 || token.length > 4096) return NextResponse.json({ error: "Enable notifications on this device first." }, { status: 400 });
  await ensurePushSchema();
  const ownedToken = await query(`select token from user_push_subscriptions where user_id=$1 and token=$2`, [user.id, token]);
  if (!ownedToken.rows.length) return NextResponse.json({ error: "This browser is not subscribed to JokaFlix alerts." }, { status: 404 });
  const allowance = await query(`insert into user_push_test_log(user_id,sent_at) values($1,now()) on conflict(user_id) do update set sent_at=now() where user_push_test_log.sent_at < now() - interval '45 seconds' returning user_id`, [user.id]);
  if (!allowance.rows.length) return NextResponse.json({ error: "Please wait a little before trying another preview." }, { status: 429 });
  try {
    const messageId = await sendPush(token, {
      title: "Your JokaFlix alerts are ready",
      body: "When a title you saved is about to arrive, we’ll send you a heads-up. Happy watching!",
      imageUrl: `${process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}/illustrations/release-now.jpg`,
      url: "/profile",
    }, { type: "push-preview" });
    if (!messageId) return NextResponse.json({ error: "This device token has expired. Turn alerts off and enable them again." }, { status: 410 });
    return NextResponse.json({ sent: true });
  } catch (error) {
    await query(`delete from user_push_test_log where user_id=$1`, [user.id]);
    console.error("JokaFlix push preview failed", error);
    return NextResponse.json({ error: "Firebase could not deliver the preview. Check that the Firebase Cloud Messaging API is enabled." }, { status: 502 });
  }
}
