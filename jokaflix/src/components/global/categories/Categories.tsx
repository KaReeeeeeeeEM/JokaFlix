"use client";

import React from "react";
import { useFetch } from "../../../api";
import { MediaCardSkeleton, MovieCard } from "../cards/MovieCard";
import { Button } from "../../ui/button";
import { Skeleton } from "../../ui/skeleton";
import type { TrendingMovie } from "../../../../types";
import { trackAnalyticsEvent } from "../../../lib/analytics-client";

export default function Categories() {
  const [selectedGenre, setSelectedGenre] = React.useState<{ id: number; name: string } | null>(null);

  const { data: genresData, loading: genresLoading } = useFetch<{ genres: { id: number; name: string }[] }>(
    {
      url: `https://api.themoviedb.org/3/genre/movie/list?api_key=${process.env.NEXT_PUBLIC_TMDB_API_KEY}`,
    }
  );
  const genres = genresData?.genres || [];

  React.useEffect(() => {
    if (!selectedGenre && genres.length > 0) {
      setSelectedGenre(genres[0]);
    }
  }, [genres, selectedGenre]);

  const { data: moviesData, loading: moviesLoading } = useFetch<{ results: TrendingMovie[] }>(
    selectedGenre
      ? {
          url: `https://api.themoviedb.org/3/discover/movie?api_key=${process.env.NEXT_PUBLIC_TMDB_API_KEY}&with_genres=${selectedGenre.id}&page=1&sort_by=popularity.desc`,
        }
      : { url: "" },
    { enabled: !!selectedGenre }
  );
  const movies = moviesData?.results || [];

  return (
    <section className="catalog-section home-categories-section reveal-up">
      <div className="home-categories-heading">
        <div>
          <p className="section-kicker">Find a mood</p>
          <h2 className="catalog-title">Browse categories</h2>
        </div>
        <p>Choose a genre and jump straight into its movie shelf.</p>
      </div>
      <div className="home-genre-pills" role="tablist" aria-label="Movie genres">
        {genresLoading
          ? Array.from({ length: 8 }).map((_, i) => (
              <Skeleton key={i} className="h-10 bg-gray-800 rounded w-28" />
            ))
          : genres.map((genre) => (
              <Button
                key={genre.id}
                type="button"
                role="tab"
                aria-selected={selectedGenre?.id === genre.id}
                variant="outline"
                className={`home-genre-pill ${selectedGenre?.id === genre.id ? "is-active" : ""}`}
                onClick={() => {
                  trackAnalyticsEvent({
                    eventType: "category_click",
                    category: genre.name,
                    metadata: { genreId: genre.id, source: "home-categories" },
                  });
                  setSelectedGenre(genre);
                }}
              >
                {genre.name}
              </Button>
            ))}
      </div>
      <div className="home-category-shelf" role="tabpanel" aria-label={`${selectedGenre?.name || "Selected genre"} movies`}>
        <div className="home-category-shelf-heading">
          <h3>{selectedGenre?.name || "Featured"} movies</h3>
          <span>Scroll to explore</span>
        </div>
        <div className="home-category-movies">
          {moviesLoading || !selectedGenre
            ? Array.from({ length: 6 }).map((_, index) => (
                <div className="home-category-movie" key={index}>
                  <MediaCardSkeleton />
                </div>
              ))
            : movies.slice(0, 12).map((movie) => (
                <div className="home-category-movie" key={movie.id}>
                  <MovieCard movie={movie} source={selectedGenre.name} />
                </div>
              ))}
          {!moviesLoading && selectedGenre && movies.length === 0 ? (
            <p className="home-category-empty">No movies found in this category.</p>
          ) : null}
        </div>
      </div>
    </section>
  );
}
