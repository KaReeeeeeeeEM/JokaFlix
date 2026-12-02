"use client";

import * as React from "react";
import { Bell, CalendarClock } from "lucide-react";
import { MovieCard } from "../global/cards/MovieCard";
import type { TrendingMovie } from "../../../types";
import { FlipClockValue } from "../global/FlipClockValue";

export function ReleaseCountdown({ date }: { date?: string }) {
  const [now, setNow] = React.useState(0);
  React.useEffect(() => {
    setNow(Date.now());
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  if (!date) return null;
  const target = new Date(`${date}T00:00:00`).getTime();
  const remaining = now ? Math.max(0, Math.floor((target - now) / 1000)) : 0;
  const days = Math.floor(remaining / 86400);
  const hours = Math.floor((remaining % 86400) / 3600);
  const minutes = Math.floor((remaining % 3600) / 60);
  const seconds = remaining % 60;
  const formatted = `${days} days ${hours} hours ${minutes} minutes ${seconds} seconds`;
  return <span className="release-countdown-hover detail-release-countdown" aria-label={target > now ? `Releases in ${formatted}` : "Released"}><CalendarClock size={16} />{target > now ? <span className="detail-release-units">{[[days, "d"], [hours, "h"], [minutes, "m"], [seconds, "s"]].map(([value, label]) => <span className="detail-release-unit" key={label as string}><FlipClockValue value={value as number} minDigits={label === "d" ? 1 : 2} /><small>{label}</small></span>)}</span> : <span>Out now</span>}</span>;
}

export default function ReleaseCountdowns() {
  const [movies, setMovies] = React.useState<TrendingMovie[]>([]);
  const [series, setSeries] = React.useState<TrendingMovie[]>([]);
  React.useEffect(() => {
    const key = process.env.NEXT_PUBLIC_TMDB_API_KEY;
    if (!key) return;
    Promise.all([
      fetch(`https://api.themoviedb.org/3/movie/upcoming?api_key=${key}&region=US`).then((r) => r.json()),
      fetch(`https://api.themoviedb.org/3/discover/tv?api_key=${key}&sort_by=first_air_date.asc&first_air_date.gte=${new Date().toISOString().slice(0, 10)}&first_air_date.lte=${new Date(Date.now() + 365 * 86400000).toISOString().slice(0, 10)}`).then((r) => r.json()),
    ]).then(([movieData, tvData]) => {
      const today = new Date().toISOString().slice(0, 10);
      setMovies((movieData.results || []).filter((item: TrendingMovie) => item.release_date > today).slice(0, 12));
      setSeries((tvData.results || []).filter((item: TrendingMovie) => !!item.first_air_date && item.first_air_date > today).slice(0, 12));
    }).catch(() => {});
  }, []);
  if (!movies.length && !series.length) return null;
  return <section className="release-countdowns-section" aria-label="Upcoming releases">
    <div className="release-countdowns-heading"><div><p className="section-kicker">Mark your calendar</p><h2>Coming soon</h2><p>Stories worth the wait, counting down to the day.</p></div><Bell aria-hidden="true" /></div>
    {movies.length > 0 && <><h3>Big-screen dates to circle</h3><div className="release-countdown-rail">{movies.map((item, index) => <div className="release-countdown-card" key={`m-${item.id}`}><MovieCard movie={{ ...item, media_type: "movie" }} index={index} source="Upcoming Movies" /></div>)}</div></>}
    {series.length > 0 && <><h3>Next chapters on the way</h3><div className="release-countdown-rail">{series.map((item, index) => <div className="release-countdown-card" key={`s-${item.id}`}><MovieCard movie={{ ...item, media_type: "tv" }} index={index} source="Upcoming Series" /></div>)}</div></>}
  </section>;
}
