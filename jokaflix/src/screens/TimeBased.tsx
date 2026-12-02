"use client";

import * as React from "react";
import { CalendarRange, ChevronDown, Search } from "lucide-react";
import type { TrendingMovie } from "../../types";
import { MovieCard } from "../components/global/cards/MovieCard";
import { DropdownMenu, DropdownMenuContent, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuTrigger } from "../components/ui/dropdown-menu";
import { Ripple } from "../components/ui/ripple";

type MovieResponse = { results?: TrendingMovie[] };
const monthOptions = Array.from({ length: 12 }, (_, index) => new Date(2000, index, 1).toLocaleString("en", { month: "long" }));

export default function TimeBasedPage() {
  const currentYear = new Date().getFullYear();
  const [year, setYear] = React.useState(String(currentYear));
  const [query, setQuery] = React.useState("");
  const [movies, setMovies] = React.useState<TrendingMovie[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState("");
  const apiKey = process.env.NEXT_PUBLIC_TMDB_API_KEY;

  React.useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      if (!apiKey) { setError("Movie search is not configured in this environment."); setLoading(false); return; }
      setLoading(true); setError("");
      try {
        let results: TrendingMovie[] = [];
        const term = query.trim();
        if (term.length >= 2) {
          const response = await fetch(`https://api.themoviedb.org/3/search/movie?api_key=${apiKey}&query=${encodeURIComponent(term)}&year=${year}&include_adult=false&page=1`, { signal: controller.signal });
          if (!response.ok) throw new Error("We couldn’t search movie releases right now.");
          const data = await response.json() as MovieResponse;
          results = (data.results || []).filter((movie) => movie.release_date?.startsWith(year));
        } else {
          const responses = await Promise.all(monthOptions.map(async (_, month) => {
            const from = `${year}-${String(month + 1).padStart(2, "0")}-01`;
            const to = new Date(Number(year), month + 1, 0).toISOString().slice(0, 10);
            const response = await fetch(`https://api.themoviedb.org/3/discover/movie?api_key=${apiKey}&include_adult=false&sort_by=primary_release_date.asc&primary_release_date.gte=${from}&primary_release_date.lte=${to}&page=1`, { signal: controller.signal });
            if (!response.ok) throw new Error("A month of releases could not be loaded.");
            const data = await response.json() as MovieResponse;
            return data.results || [];
          }));
          results = responses.flat();
        }
        if (!controller.signal.aborted) {
          const unique = new Map<number, TrendingMovie>();
          results.filter((movie) => movie.release_date?.startsWith(year)).forEach((movie) => unique.set(movie.id, { ...movie, media_type: "movie" }));
          setMovies(Array.from(unique.values()));
        }
      } catch (cause) {
        if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : "Unable to load movie releases.");
      } finally { if (!controller.signal.aborted) setLoading(false); }
    }, 220);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [apiKey, query, year]);

  return (
    <main className="page-shell time-based-page">
      <section className="page-hero movies-page-hero time-based-hero">
        <p className="section-kicker">Time-Based</p>
        <h1>Movies by year.</h1>
        <p>Browse movies month by month, or search a release you have in mind.</p>
      </section>
      <section className="time-based-toolbar" aria-label="Filter the release calendar">
        <div className="time-based-controls">
          <DropdownMenu>
            <DropdownMenuTrigger asChild><button type="button" className="time-based-year-select"><CalendarRange /><span>{year}</span><ChevronDown /></button></DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="time-based-year-menu">
              <DropdownMenuRadioGroup value={year} onValueChange={setYear}>
                {Array.from({ length: currentYear - 1900 + 11 }, (_, index) => String(currentYear + 10 - index)).map((value) => <DropdownMenuRadioItem value={value} key={value}>{value}</DropdownMenuRadioItem>)}
              </DropdownMenuRadioGroup>
            </DropdownMenuContent>
          </DropdownMenu>
          <label className="time-based-search"><Search aria-hidden="true" /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={`Search ${year} releases`} aria-label={`Search movies released in ${year}`} />{query && <button type="button" onClick={() => setQuery("")} aria-label="Clear search">×</button>}</label>
        </div>
      </section>
      <section className="time-based-results" aria-live="polite">
        <div className="time-based-result-heading"><div><p className="section-kicker">The release calendar</p><h2>{query.trim().length >= 2 ? `Search results in ${year}` : `Movies released in ${year}`}</h2></div><span>{loading ? "Gathering dates…" : `${movies.length} titles`}</span></div>
        {error && <p className="time-based-error">{error}</p>}
        {monthOptions.map((month, index) => {
          const monthMovies = movies.filter((movie) => Number(movie.release_date?.slice(5, 7)) === index + 1);
          return <section className="time-based-month" key={month} aria-labelledby={`month-${index}`}>
            <div className="time-based-month-heading"><h3 id={`month-${index}`}>{month}</h3><span>{monthMovies.length ? `${monthMovies.length} ${monthMovies.length === 1 ? "movie" : "movies"}` : "On the calendar"}</span></div>
            {loading ? <div className="time-based-loading"><Ripple /></div> : monthMovies.length ? <div className="time-based-rail">{monthMovies.map((movie) => <div className="time-based-card" key={movie.id}><MovieCard movie={movie} source="Time-Based" /></div>)}</div> : <p className="time-based-empty">No listed releases here yet. Try another year or title.</p>}
          </section>;
        })}
      </section>
    </main>
  );
}
