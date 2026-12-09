import { NextResponse } from "next/server";
import { getAdminUser } from "../../../../lib/admin";
import { ensureAppSchemaOnce, query } from "../../../../lib/db";
import { fetchTmdbTitle, type TmdbTitleDetails } from "../../../../lib/seo";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type StatsRow = {
  clicks: number | string;
  unique_viewers: number | string;
  registered_viewers: number | string;
  guest_viewers: number | string;
  total_progress_seconds: number | string;
  saved_playback_rows: number | string;
};

type ViewerRow = {
  id: string;
  label: string;
  clicks: number | string;
  progress_seconds: number | string;
  last_seen: string | null;
};

export async function GET(request: Request) {
  await ensureAppSchemaOnce();
  const admin = await getAdminUser();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403, headers: { "Cache-Control": "no-store" } });

  const url = new URL(request.url);
  const mediaType = url.searchParams.get("mediaType") === "tv" ? "tv" : url.searchParams.get("mediaType") === "movie" ? "movie" : null;
  const tmdbId = url.searchParams.get("tmdbId") || "";
  if (!mediaType || !/^\d{1,12}$/.test(tmdbId)) {
    return NextResponse.json({ error: "A valid title and media type are required." }, { status: 400, headers: { "Cache-Control": "no-store" } });
  }

  const [statsResult, viewersResult, title] = await Promise.all([
    query<StatsRow>(`
      select
        count(e.id)::int as clicks,
        count(distinct coalesce(e.user_id, e.visitor_id))::int as unique_viewers,
        count(distinct e.user_id)::int as registered_viewers,
        count(distinct e.visitor_id) filter (where e.user_id is null)::int as guest_viewers,
        coalesce((select sum(greatest(progress_seconds, 0))::bigint from user_watch_history where media_type = $1 and tmdb_id = $2), 0)::bigint as total_progress_seconds,
        (select count(*)::int from user_watch_history where media_type = $1 and tmdb_id = $2) as saved_playback_rows
      from analytics_events e
      where e.event_type = 'movie_click' and e.media_type = $1 and e.tmdb_id = $2
    `, [mediaType, tmdbId]),
    query<ViewerRow>(`
      select
        coalesce(e.user_id, e.visitor_id, min(e.id)) as id,
        coalesce(u.username, u.name, u.email, 'Guest ' || right(coalesce(e.visitor_id, 'unknown'), 4)) as label,
        count(e.id)::int as clicks,
        coalesce((select max(h.progress_seconds) from user_watch_history h where h.user_id = e.user_id and h.media_type = $1 and h.tmdb_id = $2), 0)::int as progress_seconds,
        to_char(max(e.created_at), 'Mon DD, YYYY HH24:MI') as last_seen
      from analytics_events e
      left join "user" u on u.id = e.user_id
      where e.event_type = 'movie_click' and e.media_type = $1 and e.tmdb_id = $2
      group by e.user_id, e.visitor_id, u.username, u.name, u.email
      order by count(e.id) desc, max(e.created_at) desc
      limit 8
    `, [mediaType, tmdbId]),
    fetchTmdbTitle(mediaType, tmdbId).catch(() => null),
  ]);

  const stats = statsResult.rows[0];
  const fallbackTitle = url.searchParams.get("title")?.slice(0, 180) || "Untitled";
  return NextResponse.json({
    title: title ? {
      name: (title as TmdbTitleDetails).title || (title as TmdbTitleDetails).name || fallbackTitle,
      description: (title as TmdbTitleDetails).overview || "No description is available for this title.",
      posterPath: (title as TmdbTitleDetails).poster_path || null,
      backdropPath: (title as TmdbTitleDetails).backdrop_path || null,
      runtime: (title as TmdbTitleDetails).runtime || null,
      seasons: (title as TmdbTitleDetails).number_of_seasons || null,
    } : { name: fallbackTitle, description: "Title details could not be loaded from TMDB.", posterPath: null, backdropPath: null, runtime: null, seasons: null },
    mediaType,
    stats: {
      clicks: Number(stats?.clicks || 0),
      uniqueViewers: Number(stats?.unique_viewers || 0),
      registeredViewers: Number(stats?.registered_viewers || 0),
      guestViewers: Number(stats?.guest_viewers || 0),
      totalProgressSeconds: Number(stats?.total_progress_seconds || 0),
      savedPlaybackRows: Number(stats?.saved_playback_rows || 0),
    },
    viewers: viewersResult.rows.map((row) => ({ ...row, clicks: Number(row.clicks), progress_seconds: Number(row.progress_seconds) })),
  }, { headers: { "Cache-Control": "no-store" } });
}
