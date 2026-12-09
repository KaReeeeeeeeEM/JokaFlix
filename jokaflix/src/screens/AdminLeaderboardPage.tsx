"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Activity, Film, ListOrdered, PanelLeftClose, PanelLeftOpen, Tags, Tv, Users } from "lucide-react";
import type { AdminUser } from "../lib/admin";
import type { AdminLeaderboardRow, AdminLeaderboardType } from "../lib/admin-leaderboards";
import { adminDurationOptions, type AdminDuration } from "../lib/admin-duration";
import { AdminAccountMenu, AdminDropdown, AdminSidenav, DashboardStatStrip, PaginatedTable, fetchAdminTitlePoster } from "./AdminDashboard";
import { ThemeToggle } from "../components/global/header/theme-toggle";

function AdminLeaderboardTitleCard({ row, index, type }: { row: AdminLeaderboardRow; index: number; type: "movies" | "series" }) {
  const mediaType = type === "movies" ? "movie" : "tv";
  const [posterPath, setPosterPath] = React.useState(row.poster_path || null);
  const cardRef = React.useRef<HTMLAnchorElement | null>(null);

  React.useEffect(() => {
    if (posterPath || !/^\d{1,12}$/.test(row.id)) return;
    const element = cardRef.current;
    if (!element) return;
    let cancelled = false;
    const loadPoster = () => {
      void fetchAdminTitlePoster({ title: row.label, tmdb_id: row.id, media_type: mediaType }, mediaType).then((path) => {
        if (!cancelled && path) setPosterPath(path);
      }).catch(() => undefined);
    };
    if (typeof IntersectionObserver === "undefined") {
      loadPoster();
      return () => { cancelled = true; };
    }
    const observer = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      observer.disconnect();
      loadPoster();
    }, { rootMargin: "400px" });
    observer.observe(element);
    return () => { cancelled = true; observer.disconnect(); };
  }, [mediaType, posterPath, row.id, row.label]);

  const content = <><span className="admin-title-leaderboard-rank">{String(index + 1).padStart(2, "0")}</span><div className="admin-title-leaderboard-art">{posterPath ? <Image src={`https://image.tmdb.org/t/p/w342${posterPath}`} alt="" width={72} height={108} sizes="72px" /> : <span>{type === "movies" ? "MOVIE" : "SERIES"}</span>}</div><div className="admin-title-leaderboard-copy"><strong>{row.label}</strong><span>{row.meta}</span></div><b>{formatNumber(row.value)} <small>clicks</small></b></>;
  if (!/^\d{1,12}$/.test(row.id)) return <article className="admin-title-leaderboard-card" key={`${row.id}-${index}`}>{content}</article>;
  return <Link ref={cardRef} className="admin-title-leaderboard-card" href={`/admin?section=content&mediaType=${mediaType}&tmdbId=${encodeURIComponent(row.id)}&title=${encodeURIComponent(row.label)}`}>{content}</Link>;
}

function formatNumber(value: number | string | undefined | null) {
  const numericValue = Number(value || 0);
  if (!Number.isFinite(numericValue)) return "0";

  const absoluteValue = Math.abs(numericValue);
  const suffixes = [
    { value: 1_000_000_000_000, suffix: "T" },
    { value: 1_000_000_000, suffix: "B" },
    { value: 1_000_000, suffix: "M" },
    { value: 1_000, suffix: "k" },
  ];
  const match = suffixes.find((item) => absoluteValue >= item.value);
  if (!match) return Number.isInteger(numericValue) ? numericValue.toLocaleString() : numericValue.toLocaleString(undefined, { maximumFractionDigits: 1 });

  const compactValue = numericValue / match.value;
  return `${compactValue.toLocaleString(undefined, { maximumFractionDigits: Math.abs(compactValue) >= 10 ? 0 : 1 })}${match.suffix}`;
}

function adminLeaderboardDisplayTitle(type: AdminLeaderboardType) {
  if (type === "movies") return "Movie Leaderboard";
  if (type === "series") return "Series Leaderboard";
  if (type === "genres") return "Genre Leaderboard";
  if (type === "users") return "User Leaderboard";
  return "Recent Activity";
}

const leaderboardEmptyCopy: Record<AdminLeaderboardType, { title: string; description: string; icon: typeof Film }> = {
    movies: { title: "No movie activity yet", description: "Movie rankings will appear here once viewers start watching and opening titles.", icon: Film },
    series: { title: "No series activity yet", description: "Series rankings will appear here as viewers explore episodes and shows.", icon: Tv },
    genres: { title: "No genre activity yet", description: "Genre rankings will appear after viewers explore categories.", icon: Tags },
    users: { title: "No viewer activity yet", description: "The leaderboard will fill in as viewers engage with titles.", icon: Users },
    "recent-activity": { title: "No recent activity", description: "New viewing activity will show here when it is recorded.", icon: Activity },
};

function LeaderboardEmptyState({ type }: { type: AdminLeaderboardType }) {
  const copy = leaderboardEmptyCopy[type];
  const Icon = copy.icon;

  return (
    <div className="admin-console-empty-state" role="status">
      <span className="admin-console-empty-state-icon"><Icon aria-hidden="true" /></span>
      <strong>{copy.title}</strong>
      <small>{copy.description}</small>
    </div>
  );
}

export default function AdminLeaderboardPage({
  admin,
  type,
  duration,
  periodLabel,
  rows,
}: {
  admin: AdminUser;
  type: AdminLeaderboardType;
  duration: AdminDuration;
  periodLabel: string;
  rows: AdminLeaderboardRow[];
}) {
  const router = useRouter();
  const [collapsed, setCollapsed] = React.useState(false);
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const title = adminLeaderboardDisplayTitle(type);
  const isRecentActivity = type === "recent-activity";
  const activeSection = type === "recent-activity" ? "users" : "leaderboards";
  const totalClicks = isRecentActivity ? rows.length : rows.reduce((sum, row) => sum + Number(row.value || 0), 0);
  const topRow = rows[0];

  const changeDuration = (next: AdminDuration) => {
    const query = new URLSearchParams(window.location.search);
    query.set("duration", next);
    router.push(`/admin/leaderboards/${type}?${query.toString()}`);
  };

  React.useEffect(() => {
    document.body.classList.add("is-admin-console");
    return () => document.body.classList.remove("is-admin-console");
  }, []);

  React.useEffect(() => {
    const handleShortcut = (event: KeyboardEvent) => {
      if (!(event.metaKey || event.ctrlKey) || event.key.toLowerCase() !== "b") return;
      event.preventDefault();
      if (window.matchMedia("(max-width: 900px)").matches) setMobileOpen((value) => !value);
      else setCollapsed((value) => !value);
    };
    document.addEventListener("keydown", handleShortcut, true);
    return () => document.removeEventListener("keydown", handleShortcut, true);
  }, []);

  return (
    <main className={`admin-console-page admin-leaderboard-page ${collapsed ? "is-nav-collapsed" : ""} ${mobileOpen ? "is-mobile-nav-open" : ""}`}>
      <AdminSidenav
        activeSection={activeSection}
        collapsed={collapsed}
        mobileOpen={mobileOpen}
        setActiveSection={(section) => {
          const target = section === "overview" ? "/admin" : `/admin?section=${section}`;
          router.push(target);
        }}
        setCollapsed={setCollapsed}
        setMobileOpen={setMobileOpen}
      />
      <div className="admin-console-commandbar" aria-label="Dashboard tools">
        <button
          type="button"
          className="admin-console-nav-toggle"
          onClick={() => window.matchMedia("(max-width: 900px)").matches ? setMobileOpen(true) : setCollapsed((value) => !value)}
          aria-label="Toggle admin navigation (⌘/Ctrl+B)"
          title="Toggle navigation"
        >
          {collapsed ? <PanelLeftOpen /> : <PanelLeftClose />}
        </button>
        <div className="admin-console-commandbar-spacer" />
        <div className="admin-console-theme-toggle"><ThemeToggle /></div>
        <AdminAccountMenu admin={admin} onViewProfile={() => router.push("/admin?section=profile")} />
      </div>
      <section className="admin-console-main">
        <header className="admin-console-topbar admin-leaderboard-topbar">
          <div>
            <p className="admin-console-breadcrumb">Platform <span>/</span> {title}</p>
            <h1>{title}</h1>
            <span>{isRecentActivity ? "Recent viewing activity across JokaFlix." : `Ranked by engagement across JokaFlix · ${periodLabel}`}</span>
          </div>
          <div className="admin-console-topbar-actions">
            <AdminDropdown label="Duration" showLabel={false} value={duration} options={adminDurationOptions} onChange={changeDuration} />
          </div>
        </header>

        <div className="admin-console-section-enter">
          <DashboardStatStrip metrics={[
            { label: "Ranked items", value: formatNumber(rows.length), detail: isRecentActivity ? "recent events" : "in this period" },
            { label: isRecentActivity ? "Tracked events" : "Total engagement", value: formatNumber(totalClicks), detail: isRecentActivity ? "loaded for this period" : "tracked clicks" },
            { label: "Top result", value: topRow?.label || "—", detail: topRow ? formatNumber(topRow.value) + " clicks" : "No activity yet" },
            { label: "Time period", value: periodLabel, detail: "selected dashboard range" },
          ]} />

          <section className="admin-console-grid admin-leaderboard-content-grid">
          <article className="admin-console-panel is-wide">
            <div className="admin-console-panel-heading">
              <div>
                <p className="section-kicker">{isRecentActivity ? "Live feed" : "Engagement ranking"}</p>
                <h2>{isRecentActivity ? "Recent activity" : `${formatNumber(rows.length)} ranked ${type}`}</h2>
              </div>
              <ListOrdered />
            </div>
            {(type === "movies" || type === "series") ? (
              <div className="admin-title-leaderboard-list">
                {rows.map((row, index) => <AdminLeaderboardTitleCard row={row} index={index} type={type} key={`${row.id}-${index}`} />)}
                {!rows.length && <LeaderboardEmptyState type={type} />}
              </div>
            ) : <PaginatedTable
              rows={rows}
              getRowKey={(row) => row.id}
              emptyLabel={leaderboardEmptyCopy[type].title}
              emptyDescription={leaderboardEmptyCopy[type].description}
              emptyIcon={leaderboardEmptyCopy[type].icon}
              columns={[
                { key: "rank", header: isRecentActivity ? "No." : "Rank", render: (_row) => String(rows.indexOf(_row) + 1).padStart(2, "0") },
                { key: "label", header: isRecentActivity ? "Activity" : type === "genres" ? "Category" : "Name", render: (row) => <strong>{row.label}</strong> },
                { key: "signal", header: isRecentActivity ? "Actor / Source" : "Signal", render: (row) => <span>{row.meta}</span> },
                { key: "value", header: isRecentActivity ? "Time" : "Clicks", render: (row) => isRecentActivity ? row.valueLabel : formatNumber(row.value) },
              ]}
            />}
          </article>
          </section>
        </div>
      </section>
    </main>
  );
}
