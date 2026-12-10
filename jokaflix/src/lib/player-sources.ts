type PlayerSourceOptions = {
  tmdbId: string;
  type: "movie" | "tv";
  player: "vidfast" | "2embed";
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
  resumeSeconds = 0,
}: PlayerSourceOptions) {
  const seasonNumber = season || "1";
  const episodeNumber = episode || "1";

  if (player === "vidfast") {
    const params = new URLSearchParams({ autoPlay: "true" });
    if (resumeSeconds > 0) params.set("startAt", String(resumeSeconds));

    if (type === "movie") return `https://vidfast.pro/movie/${tmdbId}?${params.toString()}`;

    params.set("nextButton", "true");
    params.set("autoNext", "true");
    return `https://vidfast.pro/tv/${tmdbId}/${seasonNumber}/${episodeNumber}?${params.toString()}`;
  }

  if (type === "movie") {
    return addResumeToEmbedUrl(`https://www.2embed.cc/embed/${tmdbId}`, resumeSeconds);
  }

  // 2embed's full-season player (embedtvfull) and the 2embed.skin mirror are
  // offline, so every series request goes to the per-episode player.
  return addResumeToEmbedUrl(
    `https://www.2embed.cc/embedtv/${tmdbId}&s=${seasonNumber}&e=${episodeNumber}`,
    resumeSeconds
  );
}
