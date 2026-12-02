import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getMessaging } from "firebase-admin/messaging";
import { query } from "./db";

function messaging() {
  const projectId = process.env.FIREBASE_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
  const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n");
  if (!projectId || !clientEmail || !privateKey) throw new Error("Firebase server credentials are not configured");
  const app = getApps().find((candidate) => candidate.name === "jokaflix-push") || initializeApp({ credential: cert({ projectId, clientEmail, privateKey }) }, "jokaflix-push");
  return getMessaging(app);
}

export async function ensurePushSchema() {
  await query(`create table if not exists user_push_subscriptions (
    user_id text not null references "user"(id) on delete cascade,
    token text primary key,
    device_label text,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
  )`);
  await query(`create table if not exists user_notification_preferences (
    user_id text primary key references "user"(id) on delete cascade,
    releases_enabled boolean not null default true,
    holidays_enabled boolean not null default true,
    release_emails_enabled boolean not null default false,
    updated_at timestamptz not null default now()
  )`);
  await query(`alter table user_notification_preferences add column if not exists release_emails_enabled boolean not null default false`);
  await query(`create table if not exists user_holiday_push_log (
    user_id text not null references "user"(id) on delete cascade,
    holiday_key text not null,
    sent_at timestamptz not null default now(),
    primary key (user_id, holiday_key)
  )`);
  await query(`create table if not exists user_push_test_log (
    user_id text primary key references "user"(id) on delete cascade,
    sent_at timestamptz not null default now()
  )`);
  await query(`create table if not exists user_release_email_log (
    user_id text not null references "user"(id) on delete cascade,
    month_key text not null,
    sent_at timestamptz not null default now(),
    primary key(user_id,month_key)
  )`);
  await query(`alter table user_release_reminders add column if not exists notified_at timestamptz`).catch(() => undefined);
  await query(`alter table user_release_reminders add column if not exists week_notified_at timestamptz`).catch(() => undefined);
  await query(`alter table user_release_reminders add column if not exists day_notified_at timestamptz`).catch(() => undefined);
}

export async function sendPush(token: string, notification: { title: string; body: string; imageUrl?: string; url?: string }, data: Record<string, string> = {}) {
  try {
    const targetPath = notification.url || "/";
    const origin = process.env.NEXT_PUBLIC_APP_URL || (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "");
    let notificationLink: string | undefined;
    try {
      const resolved = origin ? new URL(targetPath, origin) : null;
      if (resolved?.protocol === "https:") notificationLink = resolved.toString();
    } catch { /* Local preview links are handled by the service worker's notification click. */ }
    return await messaging().send({
      token,
      data: { ...data, title: notification.title, body: notification.body, ...(notification.imageUrl ? { imageUrl: notification.imageUrl } : {}), url: targetPath },
      webpush: {
        ...(notificationLink ? { fcmOptions: { link: notificationLink } } : {}),
        headers: { TTL: "86400", Urgency: "normal" },
      },
    });
  } catch (error) {
    const code = (error as { code?: string })?.code;
    if (code === "messaging/registration-token-not-registered" || code === "messaging/invalid-registration-token") {
      await query(`delete from user_push_subscriptions where token=$1`, [token]);
      return null;
    }
    throw error;
  }
}
