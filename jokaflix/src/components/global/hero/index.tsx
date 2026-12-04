"use client";

import * as React from "react"
import { useFetch } from "../../../api"
import type { TrendingMovie } from "../../../../types"
import { Clock3, Plus, Play, Star } from "lucide-react"
import Link from "next/link"
import Image from "next/image"
import { Ripple } from "../../ui/ripple"

const imageUrl = (path?: string) =>
  path ? `https://image.tmdb.org/t/p/w1280${path}` : ""

const thumbUrl = (path?: string) =>
  path ? `https://image.tmdb.org/t/p/w342${path}` : ""

const genreNames: Record<number, string> = {
  12: "Adventure",
  14: "Fantasy",
  16: "Animation",
  18: "Drama",
  27: "Horror",
  28: "Action",
  35: "Comedy",
  53: "Thriller",
  80: "Crime",
  878: "Sci-Fi",
}

export function Hero() {
  const [activeIndex, setActiveIndex] = React.useState(0)
  const [displayedImage, setDisplayedImage] = React.useState("")

  const { data, loading } = useFetch<{ results: TrendingMovie[] }>(
    { url: `https://api.themoviedb.org/3/trending/movie/day?api_key=${process.env.NEXT_PUBLIC_TMDB_API_KEY}` }
  )

  const movies = React.useMemo(() => data?.results?.filter((movie) => movie.backdrop_path || movie.poster_path).slice(0, 5) || [], [data])
  const activeMovie = movies[activeIndex] || movies[0]

  React.useEffect(() => {
    if (movies.length < 2) return

    const timeout = window.setTimeout(() => {
      setActiveIndex((current) => (current + 1) % movies.length)
    }, 5200)

    return () => window.clearTimeout(timeout)
  }, [activeIndex, movies.length])

  React.useEffect(() => {
    if (activeIndex > Math.max(movies.length - 1, 0)) {
      setActiveIndex(0)
    }
  }, [activeIndex, movies.length])

  const title = activeMovie?.title || activeMovie?.name || "JokaFlix"
  const activeImage = imageUrl(activeMovie?.backdrop_path || activeMovie?.poster_path)
  const releaseDate = activeMovie?.release_date || activeMovie?.first_air_date
  const releaseLabel = releaseDate
    ? new Intl.DateTimeFormat("en", { month: "short", day: "numeric" }).format(new Date(releaseDate))
    : "Now"
  const year = releaseDate?.slice(0, 4) || "Streaming"
  const genres = activeMovie?.genre_ids?.map((id) => genreNames[id]).filter(Boolean).slice(0, 3) || []
  const score = activeMovie?.vote_average ? activeMovie.vote_average.toFixed(1) : "New"

  React.useEffect(() => {
    if (!activeImage) return
    setDisplayedImage("")
  }, [activeImage])

  return (
    <section id="top" className="cinema-home-hero reveal-up">
      {loading || !activeMovie ? (
        <>
          <div className="cinema-home-loading" role="status" aria-label="Loading featured titles"><Ripple /></div>
          <div className="cinema-home-shade" />
        </>
      ) : (
        <>
          <div className={`cinema-home-bg ${displayedImage === activeImage ? "is-ready" : ""}`} aria-hidden="true">
            <Image
              key={activeMovie.id}
              src={activeImage}
              alt=""
              fill
              sizes="100vw"
              quality={75}
              fetchPriority={activeIndex === 0 ? "high" : "auto"}
              onLoad={() => setDisplayedImage(activeImage)}
              style={{ objectFit: "cover" }}
            />
          </div>
          <div className="cinema-home-shade" />
          <div className="cinema-home-copy" key={`copy-${activeMovie.id}`}>
            <div className="cinema-home-genres">
              {(genres.length ? genres : ["Featured", "Streaming"]).map((genre) => <span key={genre}>{genre}</span>)}
            </div>
            <h1 className={title.length > 30 ? "is-long-title" : undefined}>{title}</h1>
            <p>{activeMovie?.overview || "Stream the latest picks on JokaFlix."}</p>
            <div className="cinema-home-facts" aria-label="Title information">
              <span className="cinema-rating"><Star size={14} fill="currentColor" /> {score}</span>
              <span>{year}</span>
              <span><Clock3 size={15} /> {releaseLabel}</span>
              <span className="cinema-quality">4K</span>
            </div>
            <div className="cinema-home-actions">
              <Link href={`/movie/${activeMovie?.id}`} className="cinema-primary-action">
                <Play size={16} fill="currentColor" />
                Play Now
              </Link>
              <Link href={`/movie/${activeMovie?.id}`} className="cinema-secondary-action">
                <Plus size={17} /> Watchlist
              </Link>
            </div>
          </div>

          <div className="cinema-thumb-strip" aria-label="Featured titles">
            {movies.map((movie, index) => (
              <button
                key={movie.id}
                type="button"
                className={`cinema-thumb-button ${index === activeIndex ? "is-active" : ""}`}
                onClick={() => setActiveIndex(index)}
                aria-label={`Show ${movie.title || movie.name}`}
                style={{ "--thumb-index": index } as React.CSSProperties}
              >
                <Image src={thumbUrl(movie.backdrop_path || movie.poster_path)} alt="" fill sizes="(max-width: 640px) 25vw, 110px" quality={75} />
              </button>
            ))}
            <span className="cinema-thumb-progress" />
          </div>
        </>
      )}
    </section>
  )
}
