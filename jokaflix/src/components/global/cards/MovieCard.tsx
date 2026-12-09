"use client";

import * as React from "react";
import { Card } from "../../ui/card";
import { Ripple } from "../../ui/ripple";
import type { TrendingMovie } from "../../../../types";
import Link from "next/link";
import Image from "next/image";
import { CalendarClock, Play } from "lucide-react";
import { trackAnalyticsEvent } from "../../../lib/analytics-client";
import { FlipClockValue } from "../FlipClockValue";

function ReleaseTimer({ date }: { date: string }) {
  const [now, setNow] = React.useState(0);
  React.useEffect(() => {
    setNow(Date.now());
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const target = new Date(`${date}T00:00:00`).getTime();
  const secondsLeft = now ? Math.max(0, Math.floor((target - now) / 1000)) : 0;
  const units = [
    { value: Math.floor(secondsLeft / 86400), label: "D" },
    { value: Math.floor((secondsLeft % 86400) / 3600), label: "H" },
    { value: Math.floor((secondsLeft % 3600) / 60), label: "M" },
    { value: secondsLeft % 60, label: "S" },
  ];

  return <span className="movie-card-release-timer" aria-label={`Releases in ${units.map((unit) => `${unit.value} ${unit.label === "D" ? "days" : unit.label === "H" ? "hours" : unit.label === "M" ? "minutes" : "seconds"}`).join(", ")}`}>
    <span className="movie-card-release-units">{units.map(({ value, label }) => <span className="movie-card-release-unit" key={label}><strong><FlipClockValue value={value} minDigits={label === "D" ? 1 : 2} /></strong><small>{label}</small></span>)}</span>
  </span>;
}

type MovieCardProps = {
  movie: TrendingMovie;
  index?: number;
  active?: boolean;
  source?: string;
  ranked?: boolean;
  onNavigate?: () => void;
  hrefOverride?: string;
  subtitle?: string;
  progress?: number;
  trackClick?: boolean;
};

export function MovieCard({ movie, index, active = false, source, ranked = false, onNavigate, hrefOverride, subtitle, progress, trackClick = true }: MovieCardProps) {
  const poster = movie.backdrop_path || movie.poster_path;
  const title = movie.title || movie.name || "Untitled";
  const isSeries = movie.media_type === "tv" || !!movie.first_air_date;
  const href = hrefOverride || (isSeries ? `/series/${movie.id}` : `/movie/${movie.id}`);
  const year = (movie.release_date || movie.first_air_date)?.slice(0, 4);
  const summary = movie.overview || "Stream the latest from JokaFlix.";
  const mediaType = isSeries ? "tv" : "movie";
  const category = source || (isSeries ? "Series" : "Movies");
  const releaseDate = movie.release_date || movie.first_air_date;
  const upcoming = !!releaseDate && new Date(`${releaseDate}T00:00:00`).getTime() > new Date().setHours(0, 0, 0, 0);

  return (
    <Link
      href={href}
      aria-label={`${hrefOverride && !trackClick ? "View analytics for" : hrefOverride ? "Resume watching" : "Open details for"} ${title}`}
      className={`movie-card-link block ${active ? "is-mobile-active" : ""} ${ranked || source === "Trending Movies" ? "is-ranked" : ""} ${source === "Continue Watching" ? "continue-movie-card" : ""}`}
      onClick={() => {
        if (trackClick) trackAnalyticsEvent({
          eventType: "movie_click",
          mediaType,
          tmdbId: movie.id,
          title,
          category,
          metadata: { source: category },
        });
        onNavigate?.();
      }}
    >
      <Card className="movie-card group relative overflow-hidden border border-white/10 bg-neutral-950 py-0 shadow-2xl shadow-black/30">
        {poster && (
          <Image
            src={`https://image.tmdb.org/t/p/w780${poster}`}
            alt={title}
            className="movie-card-cover"
            fill
            sizes="(max-width: 640px) 90vw, (max-width: 1024px) 44vw, 32vw"
            quality={75}
          />
        )}
        <span className="movie-card-shade" />
        {upcoming && releaseDate && <ReleaseTimer date={releaseDate} />}
        {(ranked || source === "Trending Movies") && typeof index === "number" && (
          <span className="movie-card-count">
            {source === "Trending Movies" ? index + 1 : String(index + 1).padStart(2, "0")}
          </span>
        )}
        <div className="movie-card-body">
          <span className="movie-card-genre">{isSeries ? "Series" : "Movie"}{year ? ` · ${year}` : ""}</span>
          <h3>{title}</h3>
          <p>{subtitle || summary}</p>
        </div>
        {typeof progress === "number" && <span className="movie-card-progress" role="progressbar" aria-label="Watch progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(Math.max(0, Math.min(progress, 1)) * 100)}><span style={{ transform: `scaleX(${Math.max(0, Math.min(progress, 1))})` }} /></span>}
        <span className="movie-card-play" aria-hidden="true">
          {upcoming ? <CalendarClock size={20} /> : <Play size={20} fill="currentColor" />}
        </span>
      </Card>
    </Link>
  );
}

type MediaCardSkeletonProps = {
  index?: number;
  active?: boolean;
  ranked?: boolean;
};

export function MediaCardSkeleton({ index, active = false, ranked = false }: MediaCardSkeletonProps) {
  return (
    <div className={`movie-card-link block ${active ? "is-mobile-active" : ""}`} aria-hidden="true">
      <Card className="movie-card movie-card-skeleton group relative overflow-hidden border border-white/10 bg-neutral-950 py-0 shadow-2xl shadow-black/30">
        {ranked && typeof index === "number" && <span className="movie-card-count">{String(index + 1).padStart(2, "0")}</span>}
        <Ripple className="movie-card-ripple" />
      </Card>
    </div>
  );
}
