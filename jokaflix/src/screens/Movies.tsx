"use client";

import * as React from "react";
import { Flame, RadioTower } from "lucide-react";
import { MovieCard } from "../components/global/cards/MovieCard";
import { Skeleton } from "../components/ui/skeleton";
import type { TrendingMovie } from "../../types";

type MovieTab = "popular" | "now" | "upcoming";

type MoviePageResponse = {
  page: number;
  total_pages: number;
  results: TrendingMovie[];
};

const tabs: Array<{ id: MovieTab; label: string; icon: React.ElementType }> = [
  { id: "popular", label: "Popular", icon: Flame },
  { id: "now", label: "Now streaming", icon: RadioTower },
  { id: "upcoming", label: "Upcoming", icon: RadioTower },
];

const tabEndpoint = (tab: MovieTab, page: number, year: string, month: string, week: string) => {
  const key = process.env.NEXT_PUBLIC_TMDB_API_KEY;
  if (tab === "upcoming") {
    const start = new Date(Number(year), month ? Number(month) - 1 : 0, 1);
    const end = month ? new Date(Number(year), Number(month), 0) : new Date(Number(year), 11, 31);
    if (week) {
      const firstMonday = new Date(start);
      firstMonday.setDate(1 + ((8 - firstMonday.getDay()) % 7) + (Number(week) - 1) * 7);
      const last = new Date(firstMonday); last.setDate(firstMonday.getDate() + 6);
      const from = firstMonday.toISOString().slice(0, 10), to = (last > end ? end : last).toISOString().slice(0, 10);
      return `https://api.themoviedb.org/3/discover/movie?api_key=${key}&sort_by=primary_release_date.asc&primary_release_date.gte=${from}&primary_release_date.lte=${to}&page=${page}`;
    }
    const from = month ? `${year}-${month.padStart(2, "0")}-01` : `${year}-01-01`;
    const to = month ? new Date(Number(year), Number(month), 0).toISOString().slice(0, 10) : end.toISOString().slice(0, 10);
    return `https://api.themoviedb.org/3/discover/movie?api_key=${key}&sort_by=primary_release_date.asc&primary_release_date.gte=${from}&primary_release_date.lte=${to}&page=${page}`;
  }
  if (tab === "popular") {
    return `https://api.themoviedb.org/3/movie/popular?api_key=${key}&page=${page}`;
  }

  return `https://api.themoviedb.org/3/movie/now_playing?api_key=${key}&page=${page}`;
};

export default function MoviesPage() {
  const [activeTab, setActiveTab] = React.useState<MovieTab>("popular");
  const [releaseYear, setReleaseYear] = React.useState(String(new Date().getFullYear()));
  const [releaseMonth, setReleaseMonth] = React.useState("");
  const [releaseWeek, setReleaseWeek] = React.useState("");
  const [page, setPage] = React.useState(1);
  const [movies, setMovies] = React.useState<TrendingMovie[]>([]);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [hasMore, setHasMore] = React.useState(true);
  const sentinelRef = React.useRef<HTMLDivElement | null>(null);
  const requestRef = React.useRef(0);

  React.useEffect(() => {
    setPage(1);
    setMovies([]);
    setHasMore(true);
    setError(null);
  }, [activeTab, releaseYear, releaseMonth, releaseWeek]);

  React.useEffect(() => {
    let cancelled = false;
    const requestId = requestRef.current + 1;
    requestRef.current = requestId;

    async function loadMovies() {
      setLoading(true);
      setError(null);

      try {
        const response = await fetch(tabEndpoint(activeTab, page, releaseYear, releaseMonth, releaseWeek));
        if (!response.ok) throw new Error("Unable to load movies.");
        const data = (await response.json()) as MoviePageResponse;
        if (cancelled || requestRef.current !== requestId) return;

        setMovies((current) => {
          const seen = new Set(current.map((movie) => movie.id));
          const next = data.results
            .filter((movie) => movie.poster_path || movie.backdrop_path)
            .filter((movie) => !seen.has(movie.id))
            .map((movie) => ({ ...movie, media_type: "movie" }));
          return page === 1 ? next : [...current, ...next];
        });
        setHasMore(data.page < data.total_pages);
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : "Unable to load movies.");
      } finally {
        if (!cancelled && requestRef.current === requestId) setLoading(false);
      }
    }

    loadMovies();
    return () => {
      cancelled = true;
    };
  }, [activeTab, page, releaseYear, releaseMonth, releaseWeek]);

  React.useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && hasMore && !loading) {
          setPage((current) => current + 1);
        }
      },
      { root: null, rootMargin: "720px 0px", threshold: 0.01 }
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [hasMore, loading]);

  return (
    <main className="page-shell movies-page">
      <section className="page-hero movies-page-hero">
        <p className="section-kicker">Movies</p>
        <h1>Movies built for discovery</h1>
        <p>Switch between what is popular and what is streaming now.</p>
      </section>

      <section className="movies-library">
        <div className="movies-tabs" role="tablist" aria-label="Movie categories">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = tab.id === activeTab;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                className={active ? "movies-tab is-active" : "movies-tab"}
                onClick={() => setActiveTab(tab.id)}
              >
                <Icon className="h-4 w-4" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {activeTab === "upcoming" && <div className="release-calendar-filters" aria-label="Filter releases by date">
          <label>Year <select value={releaseYear} onChange={(event) => setReleaseYear(event.target.value)}>{Array.from({ length: 6 }, (_, i) => String(new Date().getFullYear() + i)).map((value) => <option key={value}>{value}</option>)}</select></label>
          <label>Month <select value={releaseMonth} onChange={(event) => { setReleaseMonth(event.target.value); setReleaseWeek(""); }}><option value="">All year</option>{Array.from({ length: 12 }, (_, i) => <option key={i + 1} value={String(i + 1)}>{new Date(2000, i, 1).toLocaleString("en", { month: "long" })}</option>)}</select></label>
          <label>Week of month <select value={releaseWeek} disabled={!releaseMonth} onChange={(event) => setReleaseWeek(event.target.value)}><option value="">Any week</option>{[1, 2, 3, 4, 5].map((week) => <option key={week} value={String(week)}>Week {week}</option>)}</select></label>
        </div>}

        <div className="movies-grid">
          {movies.map((movie, index) => (
            <MovieCard key={`${activeTab}-${movie.id}`} movie={movie} index={index} source={tabs.find((tab) => tab.id === activeTab)?.label || "Movies"} />
          ))}
          {loading &&
            Array.from({ length: page === 1 ? 10 : 5 }).map((_, index) => (
              <Skeleton key={`${activeTab}-loading-${page}-${index}`} className="movies-card-skeleton" />
            ))}
        </div>

        {error && <p className="movies-page-error">{error}</p>}
        <div ref={sentinelRef} className="movies-scroll-sentinel" aria-hidden="true" />
      </section>
    </main>
  );
}
