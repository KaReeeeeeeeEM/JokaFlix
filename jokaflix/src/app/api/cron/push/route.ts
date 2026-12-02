import { NextResponse } from "next/server";
import { query } from "../../../../lib/db";
import { ensurePushSchema, sendPush } from "../../../../lib/firebase-push-server";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

function authorized(request: Request) {
  return Boolean(process.env.CRON_SECRET) && request.headers.get("authorization") === `Bearer ${process.env.CRON_SECRET}`;
}

function darDateKey() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Dar_es_Salaam", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
}

function holidayForToday(dateKey: string) {
  const [year, month, day] = dateKey.split("-").map(Number);
  const blackFriday = (candidateYear: number) => {
    const date = new Date(Date.UTC(candidateYear, 10, 30));
    date.setUTCDate(date.getUTCDate() - ((date.getUTCDay() + 2) % 7));
    return date.toISOString().slice(0, 10);
  };
  const date = `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  const holidays: Record<string, { key: string; title: string; body: string; url: string }> = {
    [`${year}-01-01`]: { key: "new-year", title: "Happy New Year!", body: "Start the year with a story worth remembering. Put on When Harry Met Sally for a warm, funny movie night.", url: "/movie/339" },
    [`${year}-02-14`]: { key: "valentines-day", title: "Happy Valentine’s Day!", body: "Celebrate with a love story. Crazy Rich Asians is ready for your next movie night.", url: "/movie/455207" },
    [`${year}-10-31`]: { key: "halloween", title: "Happy Halloween!", body: "A spooky movie night is calling. Discover your next fright on JokaFlix.", url: "/movies?genre=horror" },
    [blackFriday(year)]: { key: "black-friday", title: "Happy Black Friday!", body: "Make time for a movie marathon. The Batman is ready when you are.", url: "/movie/414906" },
    [`${year}-12-25`]: { key: "christmas", title: "Merry Christmas!", body: "Wishing you a cozy holiday. Home Alone is a festive favorite for your movie night.", url: "/movie/771" },
  };
  const fixed = holidays[date];
  if (fixed) return fixed;
  const parsed = new Date(`${date}T12:00:00Z`);
  const islamic = Object.fromEntries(new Intl.DateTimeFormat("en-u-ca-islamic-umalqura", { timeZone: "Africa/Dar_es_Salaam", month: "numeric", day: "numeric" }).formatToParts(parsed).map((part) => [part.type, part.value]));
  if (islamic.month === "10" && islamic.day === "1") return { key: `eid-fitr-${date}`, title: "Eid Mubarak!", body: "Wishing you a joyful Eid. Gather around a story you love and celebrate together.", url: "/movies?genre=family" };
  if (islamic.month === "12" && islamic.day === "10") return { key: `eid-adha-${date}`, title: "Eid al-Adha Mubarak!", body: "May your day be filled with joy and good company. Find a family movie to enjoy together.", url: "/movies?genre=family" };
  return null;
}

export async function GET(request: Request) {
  if (!authorized(request)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  await ensurePushSchema();
  const kind = new URL(request.url).searchParams.get("kind");
  let releaseSent = 0;
  let holidaySent = 0;

  if (!kind || kind === "release") {
    await query(`create table if not exists user_release_reminders (user_id text not null references "user"(id) on delete cascade, media_type text not null, tmdb_id text not null, title text not null, release_date date not null, poster_path text, enabled boolean not null default true, created_at timestamptz not null default now(), notified_at timestamptz, week_notified_at timestamptz, day_notified_at timestamptz, primary key(user_id,media_type,tmdb_id))`);
    await query(`alter table user_release_reminders add column if not exists notified_at timestamptz`);
    await query(`alter table user_release_reminders add column if not exists week_notified_at timestamptz`);
    await query(`alter table user_release_reminders add column if not exists day_notified_at timestamptz`);
    const due = await query<{ user_id: string; tokens: string[]; tmdb_id: string; media_type: string; title: string; poster_path: string | null; release_date: string; notified_at: Date | null; week_notified_at: Date | null; day_notified_at: Date | null }>(`select r.user_id,array_agg(s.token) tokens,r.tmdb_id,r.media_type,r.title,r.poster_path,r.release_date::text,r.notified_at,r.week_notified_at,r.day_notified_at from user_release_reminders r join user_push_subscriptions s on s.user_id=r.user_id left join user_notification_preferences p on p.user_id=r.user_id where r.enabled=true and r.release_date <= (now() at time zone 'Africa/Dar_es_Salaam')::date + interval '7 days' and coalesce(p.releases_enabled,true)=true group by r.user_id,r.tmdb_id,r.media_type,r.title,r.poster_path,r.release_date,r.notified_at,r.week_notified_at,r.day_notified_at`);
    for (const item of due.rows) {
      try {
        const daysUntil = Math.max(0, Math.ceil((new Date(`${item.release_date}T00:00:00Z`).getTime() - new Date(`${darDateKey()}T00:00:00Z`).getTime()) / 86_400_000));
        let reminder: { title: string; body: string; key: string; column: string } | null = null;
        if (daysUntil === 0 && !item.notified_at) reminder = { title: `${item.title} is out now`, body: `The wait is over. ${item.title} is now available on JokaFlix.`, key: "release", column: "notified_at" };
        else if (daysUntil === 1 && !item.day_notified_at) reminder = { title: `${item.title} arrives tomorrow`, body: `Your saved title is almost here. ${item.title} releases tomorrow.`, key: "release-day", column: "day_notified_at" };
        else if (daysUntil >= 2 && daysUntil <= 7 && !item.week_notified_at) reminder = { title: `${item.title} is coming soon`, body: daysUntil === 7 ? `One week to go until ${item.title} arrives.` : `${item.title} arrives in ${daysUntil} days. It’s on your JokaFlix list.`, key: "release-week", column: "week_notified_at" };
        if (!reminder) continue;
        let delivered = 0;
        for (const token of item.tokens) {
          const messageId = await sendPush(token, { title: reminder.title, body: reminder.body, imageUrl: item.poster_path ? `https://image.tmdb.org/t/p/w500${item.poster_path}` : `${process.env.NEXT_PUBLIC_APP_URL || "https://joka-flix.vercel.app"}/illustrations/release-now.jpg`, url: `/${item.media_type === "tv" ? "series" : "movie"}/${item.tmdb_id}` }, { type: reminder.key, titleId: item.tmdb_id });
          if (messageId) delivered += 1;
        }
        if (!delivered) continue;
        releaseSent += delivered;
        await query(`update user_release_reminders set ${reminder.column}=now() where user_id=$1 and media_type=$2 and tmdb_id=$3`, [item.user_id,item.media_type,item.tmdb_id]);
      } catch (error) { console.error("JokaFlix release push failed", error); }
    }
  }

  if (!kind || kind === "holiday") {
    const date = darDateKey();
    const holiday = holidayForToday(date);
    if (holiday) {
      const users = await query<{ user_id: string; tokens: string[] }>(`select s.user_id,array_agg(s.token) tokens from user_push_subscriptions s left join user_notification_preferences p on p.user_id=s.user_id where coalesce(p.holidays_enabled,true)=true group by s.user_id`);
      for (const item of users.rows) {
        const logged = await query(`insert into user_holiday_push_log(user_id,holiday_key) values($1,$2) on conflict do nothing returning user_id`, [item.user_id, `${holiday.key}:${date}`]);
        if (!logged.rows.length) continue;
        try { for (const token of item.tokens) await sendPush(token, { title: holiday.title, body: holiday.body, imageUrl: `${process.env.NEXT_PUBLIC_APP_URL || "https://joka-flix.vercel.app"}/illustrations/holiday-watch-party.jpg`, url: holiday.url }, { type: "holiday", holiday: holiday.key }); holidaySent += item.tokens.length; }
        catch (error) { await query(`delete from user_holiday_push_log where user_id=$1 and holiday_key=$2`, [item.user_id, `${holiday.key}:${date}`]); console.error("JokaFlix holiday push failed", error); }
      }
    }
  }
  return NextResponse.json({ ok: true, releaseSent, holidaySent });
}
