import { NextResponse } from "next/server";
import { query } from "../../../../lib/db";
import { requireUser } from "../../../../lib/server-session";

export const dynamic = "force-dynamic";

async function ensureTable() {
  await query(`create table if not exists user_release_reminders (
    user_id text not null references "user"(id) on delete cascade,
    media_type text not null check (media_type in ('movie','tv')),
    tmdb_id text not null,
    title text not null,
    release_date date not null,
    poster_path text,
    enabled boolean not null default true,
    created_at timestamptz not null default now(),
    primary key (user_id, media_type, tmdb_id)
  )`);
}

export async function GET(request: Request) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ enabled: false }, { status: 401 });
  const url = new URL(request.url);
  const mediaType = url.searchParams.get("mediaType") === "tv" ? "tv" : "movie";
  const tmdbId = url.searchParams.get("tmdbId") || "";
  await ensureTable();
  const result = await query<{ enabled: boolean }>(`select enabled from user_release_reminders where user_id=$1 and media_type=$2 and tmdb_id=$3`, [user.id, mediaType, tmdbId]);
  return NextResponse.json({ enabled: result.rows[0]?.enabled ?? false }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Login required" }, { status: 401 });
  const body = await request.json();
  const mediaType = body.mediaType === "tv" ? "tv" : "movie";
  const tmdbId = String(body.tmdbId || "");
  const title = String(body.title || "").slice(0, 250);
  const releaseDate = String(body.releaseDate || "");
  if (!/^\d+$/.test(tmdbId) || !title || !/^\d{4}-\d{2}-\d{2}$/.test(releaseDate) || new Date(releaseDate) <= new Date()) return NextResponse.json({ error: "Invalid upcoming release" }, { status: 400 });
  await ensureTable();
  await query(`insert into user_release_reminders (user_id,media_type,tmdb_id,title,release_date,poster_path,enabled)
    values ($1,$2,$3,$4,$5,$6,true) on conflict (user_id,media_type,tmdb_id) do update set title=excluded.title, release_date=excluded.release_date, poster_path=excluded.poster_path, enabled=true`,
    [user.id, mediaType, tmdbId, title, releaseDate, typeof body.posterPath === "string" ? body.posterPath : null]);
  return NextResponse.json({ enabled: true });
}

export async function DELETE(request: Request) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Login required" }, { status: 401 });
  const body = await request.json();
  const mediaType = body.mediaType === "tv" ? "tv" : "movie";
  await ensureTable();
  await query(`update user_release_reminders set enabled=false where user_id=$1 and media_type=$2 and tmdb_id=$3`, [user.id, mediaType, String(body.tmdbId || "")]);
  return NextResponse.json({ enabled: false });
}
