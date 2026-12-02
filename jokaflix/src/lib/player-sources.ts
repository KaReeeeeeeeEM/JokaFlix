type PlayerSourceOptions = {
  tmdbId: string;
  type: "movie" | "tv";
  player: "gibox" | "2embed";
  season?: string | null;
  episode?: string | null;
  full?: boolean;
  resumeSeconds?: number;
};

function addResumeToEmbedUrl(src: string, resumeSeconds: number) {
  if (!src || resumeSeconds <= 0) return src;

  const separator = src.includes("?") || src.includes("&") ? "&" : "?";
  const encodedResume = encodeURIComponent(String(resumeSeconds));

  return `${src}${separator}start=${encodedResume}&t=${encodedResume}&startTime=${encodedResume}&resume=${encodedResume}`;
}

export function buildProviderPlayerUrl({
  tmdbId,
  type,
  player,
  season,
  episode,
  full,
  resumeSeconds = 0,
}: PlayerSourceOptions) {
  if (player === "gibox") {
    if (type === "movie") return `https://embed.gibox.live/embed/movie/${tmdbId}`;
    return `https://embed.gibox.live/embed/tv/${tmdbId}/${season || "1"}/${episode || "1"}?episodes=1&autonext=1`;
  }

  if (type === "movie") {
    return addResumeToEmbedUrl(`https://www.2embed.cc/embed/${tmdbId}`, resumeSeconds);
  }

  if (full) {
    return addResumeToEmbedUrl(`https://www.2embed.cc/embedtvfull/${tmdbId}`, resumeSeconds);
  }

  if (season && episode) {
    return addResumeToEmbedUrl(`https://www.2embed.skin/embedtv/${tmdbId}&s=${season}&e=${episode}`, resumeSeconds);
  }

  return addResumeToEmbedUrl(`https://www.2embed.skin/embedtvfull/${tmdbId}`, resumeSeconds);
}
