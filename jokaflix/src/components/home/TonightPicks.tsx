"use client";

import * as React from "react";
import Link from "next/link";
import { Film, Tv } from "lucide-react";
import { useFetch } from "../../api";
import type { TrendingMovie } from "../../../types";
import { MovieCard } from "../global/cards/MovieCard";
import { Ripple } from "../ui/ripple";

type MediaKind = "movie" | "tv";

export default function TonightPicks() {
  const [kind, setKind] = React.useState<MediaKind>("movie");
  const [period, setPeriod] = React.useState(() => new Date().getHours());
  React.useEffect(() => {
    const timer = window.setInterval(() => setPeriod(new Date().getHours()), 60_000);
    return () => window.clearInterval(timer);
  }, []);
  const watchPrompt = period < 5 ? "What are we watching late tonight?" : period < 12 ? "What are we watching this morning?" : period < 17 ? "What are we watching this afternoon?" : period < 21 ? "What are we watching this evening?" : "What are we watching tonight?";
  const endpoint = kind === "movie" ? "movie/now_playing" : "tv/on_the_air";
  const { data, loading } = useFetch<{ results: TrendingMovie[] }>({
    url: `https://api.themoviedb.org/3/${endpoint}?api_key=${process.env.NEXT_PUBLIC_TMDB_API_KEY}&page=1`,
  });
  const picks = data?.results || [];

  return (
    <section className="tonight-picks-section reveal-up" aria-labelledby="tonight-picks-title">
      <div className="tonight-picks-intro">
        <div>
          <p className="section-kicker">A good place to start</p>
          <h2 id="tonight-picks-title">{watchPrompt}</h2>
          <p>Fresh picks for your next movie night or series binge.</p>
        </div>
        <div className="tonight-picks-switch" role="tablist" aria-label="Choose what to watch">
          <button type="button" role="tab" aria-selected={kind === "movie"} className={kind === "movie" ? "is-active" : ""} onClick={() => setKind("movie")}>
            <Film aria-hidden="true" /> Movies
          </button>
          <button type="button" role="tab" aria-selected={kind === "tv"} className={kind === "tv" ? "is-active" : ""} onClick={() => setKind("tv")}>
            <Tv aria-hidden="true" /> Series
          </button>
        </div>
      </div>
      <div className="tonight-picks-rail">
        {loading
          ? <div className="horizontal-rail-loader" role="status" aria-label="Loading picks"><Ripple /></div>
          : picks.slice(0, 10).map((item) => (
              <div className="tonight-pick-card" key={item.id}>
                <MovieCard movie={{ ...item, media_type: kind }} source={kind === "movie" ? "Tonight’s Picks" : "Series to Start"} />
              </div>
            ))}
      </div>
      <Link className="tonight-picks-more" href={kind === "movie" ? "/movies" : "/series"}>
        Explore all {kind === "movie" ? "movies" : "series"} <span aria-hidden="true">→</span>
      </Link>
    </section>
  );
}
