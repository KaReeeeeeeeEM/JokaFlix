import Link from "next/link";
import { ArrowUpRight, Compass, Film, Grid3X3, Search, Tv, UsersRound } from "lucide-react";

const discoveryLinks = [
  { href: "/?search=1", label: "Search everything", copy: "Movies, shows and people in one fast search.", icon: Search, tone: "red" },
  { href: "/movies", label: "Movie night", copy: "Popular releases and what is streaming now.", icon: Film, tone: "amber" },
  { href: "/series", label: "Find a new series", copy: "Binge-worthy stories and shows airing today.", icon: Tv, tone: "violet" },
  { href: "/genres", label: "Pick a mood", copy: "Jump from comedy to crime in a single tap.", icon: Grid3X3, tone: "cyan" },
  { href: "/actors", label: "Follow the cast", copy: "Start with a familiar face and explore their work.", icon: UsersRound, tone: "green" },
];

export default function DiscoveryHub() {
  return (
    <section className="discovery-hub" aria-labelledby="discovery-heading">
      <div className="discovery-heading">
        <div>
          <p><Compass /> Find it faster</p>
          <h2 id="discovery-heading">What are you in the mood for?</h2>
        </div>
        <span>Five ways into your next favorite story.</span>
      </div>
      <div className="discovery-grid">
        {discoveryLinks.map(({ href, label, copy, icon: Icon, tone }, index) => (
          <Link className={`discovery-card is-${tone}`} href={href} key={href}>
            <span className="discovery-card-index">{String(index + 1).padStart(2, "0")}</span>
            <Icon className="discovery-card-icon" />
            <span className="discovery-card-copy">
              <strong>{label}</strong>
              <small>{copy}</small>
            </span>
            <ArrowUpRight className="discovery-card-arrow" />
          </Link>
        ))}
      </div>
    </section>
  );
}
