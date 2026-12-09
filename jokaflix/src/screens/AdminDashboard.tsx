"use client";

import * as React from "react";
import Link from "next/link";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  LineChart,
  Pie,
  PieChart,
  XAxis,
  YAxis,
} from "recharts";
import {
  BarChart3,
  Ban,
  BrainCircuit,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Clipboard,
  Crown,
  Download,
  Eye,
  FileText,
  Film,
  Gauge,
  Heart,
  LayoutDashboard,
  LineChartIcon,
  ListOrdered,
  LogOut,
  MoreVertical,
  PanelLeftClose,
  PanelLeftOpen,
  PieChartIcon,
  Plus,
  ScrollText,
  Search,
  Send,
  Activity,
  BadgeCheck,
  Tags,
  Trash2,
  Trophy,
  Tv,
  User,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { toast } from "react-hot-toast";
import type { AdminUser } from "../lib/admin";
import { MovieCard } from "../components/global/cards/MovieCard";
import type { TrendingMovie } from "../../types";
import { authClient } from "../lib/auth-client";
import { notifyAuthChanged } from "../lib/auth-events";
import { ThemeToggle } from "../components/global/header/theme-toggle";
import { Button } from "../components/ui/button";
import { DashRing } from "../components/ui/dash-ring";
import { Skeleton } from "../components/ui/skeleton";
import { ChartContainer, ChartLegend, ChartTooltip, ChartTooltipContent, type ChartConfig } from "../components/ui/chart";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "../components/ui/dropdown-menu";

type Summary = {
  clicksToday: number;
  activeToday: number;
  onlineNow: number;
  totalUsers: number;
  registeredToday: number;
  totalClicks30Days: number;
  active30Days: number;
  movieClicks30Days: number;
  seriesClicks30Days: number;
  moviesTouched30Days: number;
  seriesTouched30Days: number;
  clicksPerActiveUser: number;
};

type TitleRank = { title: string; media_type: string; tmdb_id: string | null; clicks: number; total_count?: number; poster_path?: string | null; backdrop_path?: string | null };
type SelectedAdminTitle = { mediaType: "movie" | "tv"; tmdbId: string; title: string };
type CategoryRank = { category: string; clicks: number; total_count?: number };
type UserRank = { label: string; clicks: number; total_count?: number };
type WeeklyPoint = { day: string; movies: number; series: number; clicks: number; users: number };
type RecentActivity = { title: string; media_type: string; category: string; user_label: string; happened_at: string; total_count?: number };
type EngagementSplit = { name: string; value: number };
type NewUserPoint = { day: string; users: number };
type UserDirectoryItem = {
  id: string;
  label: string;
  email: string;
  role: string;
  joined_at: string;
  last_seen: string | null;
  clicks_30d: number;
  active_hours_30d: number;
  favorite_category: string;
  favorite_title: string;
  online: boolean;
};
type AuditLog = { id: string; event_type: string; media_type: string; target: string; category: string; actor: string; pathname: string; happened_at: string };
type AuditHeatmapPoint = { dow: number; hour: number; value: number };
type AdminDuration = "today" | "yesterday" | "this_week" | "last_week" | "this_month" | "last_month" | "last_7_days" | "last_30_days" | "last_90_days" | "all_time";
type ReportHistoryItem = { id: string; title: string; report_type: string; format: string; row_count: number; generated_by: string; generated_at: string; duration: AdminDuration; sections: string };
type ReportTemplateItem = {
  id: string;
  name: string;
  description: string;
  report_type: ReportType;
  duration: AdminDuration;
  sections: string;
  fields: string;
  ai_prompt: string;
  template_body: string;
  created_by: string;
  updated_at: string;
};
type UserDetail = {
  profile: { id: string; label: string; email: string; name: string | null; username: string | null; role: string; joined_at: string };
  stats: {
    clicks_30d: number;
    movie_clicks_30d: number;
    series_clicks_30d: number;
    active_hours_30d: number;
    distinct_categories_30d: number;
    last_seen: string | null;
    online: boolean;
    behaviorTags: string[];
  };
  activityTrend: { day: string; clicks: number; active_hours: number }[];
  mediaMix: { name: string; value: number }[];
  categoryMix: CategoryRank[];
  topTitles: { title: string; media_type: string; clicks: number }[];
  recentEvents: { id: string; event_type: string; target: string; category: string; media_type: string; happened_at: string }[];
};
type ChatMessage = { id: string; role: "assistant" | "user"; content: string; pending?: boolean };

type AnalyticsData = {
  period: { duration: AdminDuration; label: string };
  summary: Summary;
  topMovies: TitleRank[];
  topSeries: TitleRank[];
  clickTrend: { label: string; clicks: number }[];
  weeklyTrend: WeeklyPoint[];
  bestCategories: CategoryRank[];
  leaderboard: UserRank[];
  activeUsers: { day: string; users: number }[];
  mediaSplit: { name: string; value: number }[];
  engagementSplit: EngagementSplit[];
  newUsersTrend: NewUserPoint[];
  userDirectory: UserDirectoryItem[];
  reportHistory: ReportHistoryItem[];
  reportTemplates: ReportTemplateItem[];
  auditLogs: AuditLog[];
  auditHeatmap: AuditHeatmapPoint[];
  recentActivity: RecentActivity[];
};

type SectionId = "overview" | "traffic" | "content" | "users" | "leaderboards" | "audit" | "reports" | "campaign" | "ai" | "settings" | "feedback" | "account-deletions" | "profile";
type LeaderboardTab = "movies" | "series" | "genres" | "users";
type ReportType = "executive" | "activity" | "users" | "content" | "audit";
type ReportFormat = "csv" | "pdf";
type CampaignTemplateId = "weekly" | "winback" | "premiere" | "family";
type CampaignPosterCriteria = "trending" | "top_movies" | "top_series" | "personalized";
type CampaignPosterLayout = "strip" | "grid" | "hero";
type CampaignRecipientMode = "all" | "selected";
type CampaignPosterItem = TitleRank & { type: string; imageUrl?: string };

const chartColors = ["var(--primary)", "color-mix(in oklab, var(--primary) 62%, var(--app-text))", "color-mix(in oklab, var(--primary) 38%, var(--app-text))", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)"];
const dashboardChartConfig = {
  clicks: { label: "Clicks", color: "var(--primary)" },
  users: { label: "Users", color: "color-mix(in oklab, var(--primary) 48%, var(--app-text))" },
  movies: { label: "Movies", color: "var(--primary)" },
  series: { label: "Series", color: "color-mix(in oklab, var(--primary) 72%, var(--app-text))" },
  active_hours: { label: "Active hours", color: "color-mix(in oklab, var(--primary) 48%, var(--app-text))" },
  value: { label: "Activity", color: "var(--primary)" },
  name: { label: "Category", color: "var(--primary)" },
} satisfies ChartConfig;
const tooltipStyle = {
  background: "var(--app-panel-strong)",
  border: "1px solid var(--app-border)",
  borderRadius: 12,
  color: "var(--app-text)",
  boxShadow: "0 12px 32px var(--app-shadow)",
};

const durationOptions: { id: AdminDuration; label: string }[] = [
  { id: "today", label: "Today" },
  { id: "yesterday", label: "Yesterday" },
  { id: "this_week", label: "This week" },
  { id: "last_week", label: "Last week" },
  { id: "this_month", label: "This month" },
  { id: "last_month", label: "Last month" },
  { id: "last_7_days", label: "Last 7 days" },
  { id: "last_30_days", label: "Last 30 days" },
  { id: "last_90_days", label: "Last 90 days" },
  { id: "all_time", label: "All time" },
];

const reportSectionOptions = [
  { id: "summary", label: "Executive summary" },
  { id: "audience", label: "Audience growth" },
  { id: "content", label: "Content performance" },
  { id: "activity", label: "Activity trend" },
  { id: "users", label: "User table" },
  { id: "leaderboards", label: "Leaderboards" },
  { id: "audit", label: "Audit logs" },
  { id: "health", label: "Platform health" },
  { id: "recommendations", label: "Recommendations" },
];

const navItems: { id: SectionId; label: string; icon: LucideIcon }[] = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "traffic", label: "Traffic", icon: LineChartIcon },
  { id: "content", label: "Content", icon: Film },
  { id: "users", label: "Users", icon: Users },
  { id: "leaderboards", label: "Leaderboards", icon: Trophy },
  { id: "audit", label: "Audit Logs", icon: ScrollText },
  { id: "reports", label: "Reports", icon: FileText },
  { id: "campaign", label: "Campaign", icon: Send },
  { id: "ai", label: "AI Manager", icon: BrainCircuit },
  { id: "settings", label: "Settings", icon: Gauge },
  { id: "feedback", label: "Feedback", icon: Heart },
  { id: "account-deletions", label: "Account deletion requests", icon: Trash2 },
];

const sectionIds: SectionId[] = [...navItems.map((item) => item.id), "profile"];

const leaderboardTabs: { id: LeaderboardTab; label: string; icon: LucideIcon }[] = [
  { id: "movies", label: "Movies", icon: Film },
  { id: "series", label: "Series", icon: Tv },
  { id: "genres", label: "Genres", icon: Tags },
  { id: "users", label: "Users", icon: Crown },
];

function readQueryOption<T extends string>(key: string, fallback: T, allowed: readonly T[]) {
  if (typeof window === "undefined") return fallback;
  const value = new URL(window.location.href).searchParams.get(key);
  return value && allowed.includes(value as T) ? (value as T) : fallback;
}

function updateDashboardQuery(updates: Record<string, string | null>) {
  if (typeof window === "undefined") return;
  const url = new URL(window.location.href);
  Object.entries(updates).forEach(([key, value]) => {
    if (value) url.searchParams.set(key, value);
    else url.searchParams.delete(key);
  });
  window.history.replaceState(null, "", `${url.pathname}${url.search}${url.hash}`);
}

const reportOptions: { id: ReportType; label: string; description: string }[] = [
  { id: "executive", label: "Executive summary", description: "Board-ready KPIs for investors and strategic updates." },
  { id: "activity", label: "Activity report", description: "Daily events, active users, movie clicks, and series clicks." },
  { id: "users", label: "Users report", description: "User status, roles, join dates, and 30-day activity." },
  { id: "content", label: "Content report", description: "Top titles, categories, audience reach, and engagement." },
  { id: "audit", label: "Audit logs", description: "Recent tracked user and guest activity for governance." },
];

const reportTypeDropdownOptions = reportOptions.map(({ id, label }) => ({ id, label }));
const reportFormatOptions: { id: ReportFormat; label: string }[] = [
  { id: "pdf", label: "PDF document" },
  { id: "csv", label: "CSV data file" },
];

const campaignTemplates: { id: CampaignTemplateId; label: string; subject: string; tone: string; body: string; cta: string }[] = [
  {
    id: "weekly",
    label: "Weekly story picks",
    subject: "Your next JokaFlix picks are ready",
    tone: "Warm, cinematic, and recommendation-led",
    body: "We picked a fresh set of movies and series based on what JokaFlix viewers are opening, saving, and rating this week. Start with the highlights below and keep building your personal watchlist.",
    cta: "Open JokaFlix",
  },
  {
    id: "winback",
    label: "Come back",
    subject: "New stories are waiting on JokaFlix",
    tone: "Short, direct, and reactivation-focused",
    body: "You have new titles waiting in JokaFlix. Jump back in, continue where you stopped, and discover the picks that are trending with viewers right now.",
    cta: "Continue watching",
  },
  {
    id: "premiere",
    label: "Premiere alert",
    subject: "Featured premieres on JokaFlix",
    tone: "Premium, urgent, and launch-focused",
    body: "Make your next watch feel like a premiere. We have assembled standout titles with strong audience momentum so every viewer has something worth opening first.",
    cta: "See premieres",
  },
  {
    id: "family",
    label: "Family picks",
    subject: "Easy picks for everyone watching together",
    tone: "Friendly, clear, and family-watch focused",
    body: "Bring everyone together around a great story. These picks make browsing faster and help viewers choose a title without scrolling for too long.",
    cta: "Browse picks",
  },
];

const campaignPosterCriteriaOptions: { id: CampaignPosterCriteria; label: string }[] = [
  { id: "trending", label: "Trending now" },
  { id: "top_movies", label: "Top movies" },
  { id: "top_series", label: "Top series" },
  { id: "personalized", label: "Personalized mix" },
];

const campaignPosterLayouts: { id: CampaignPosterLayout; label: string }[] = [
  { id: "strip", label: "Poster strip" },
  { id: "grid", label: "Poster grid" },
  { id: "hero", label: "Hero with posters" },
];

const reportSamples: Record<ReportType, { title: string; audience: string; sections: string[]; highlights: string[] }> = {
  executive: {
    title: "JokaFlix Executive Investor Summary",
    audience: "Investors, board updates, and strategic partners",
    sections: ["Executive KPI snapshot", "Audience growth", "Engagement quality", "Content winners", "Risks and next actions"],
    highlights: ["Registered users and active audience", "Top categories and highest-intent content", "Momentum narrative for investor pitch decks"],
  },
  activity: {
    title: "Platform Activity Report",
    audience: "Operations, product, and growth teams",
    sections: ["Daily active users", "Hourly clicks", "Movie vs series activity", "Traffic spikes", "Retention signals"],
    highlights: ["Activity by day and hour", "User engagement concentration", "Operational periods that need attention"],
  },
  users: {
    title: "User Growth and Status Report",
    audience: "Customer success and management",
    sections: ["New user trend", "Online and offline status", "Role distribution", "High-value users", "Dormant accounts"],
    highlights: ["Currently online users", "30-day active users", "Profiles with the highest activity"],
  },
  content: {
    title: "Content Performance Report",
    audience: "Content acquisition and marketing",
    sections: ["Top movies", "Top series", "Best categories", "Audience reach", "Catalog gaps"],
    highlights: ["Most-loved titles", "Category demand", "Content that can support campaigns"],
  },
  audit: {
    title: "Audit Logs Report",
    audience: "Governance, support, and security",
    sections: ["Recent activity ledger", "Actor and target", "Event categories", "Heatmap by day and hour", "Follow-up notes"],
    highlights: ["Traceable user actions", "Guest activity patterns", "Governance-ready event history"],
  },
};

const weekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function formatMediaType(value: string) {
  if (value === "tv") return "Series";
  if (value === "movie") return "Movies";
  return value.charAt(0).toUpperCase() + value.slice(1);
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

  if (!match) {
    return Number.isInteger(numericValue)
      ? numericValue.toLocaleString()
      : numericValue.toLocaleString(undefined, { maximumFractionDigits: 1 });
  }

  const compactValue = numericValue / match.value;
  const maximumFractionDigits = Math.abs(compactValue) >= 10 ? 0 : 1;
  return `${compactValue.toLocaleString(undefined, {
    maximumFractionDigits,
    minimumFractionDigits: 0,
  })}${match.suffix}`;
}

function formatChartValue(value: unknown) {
  return formatNumber(typeof value === "number" || typeof value === "string" ? value : 0);
}

function formatChartLabel(value: unknown) {
  const label = String(value || "");
  const compactLabels: Record<string, string> = {
    "Registered users": "Users",
    "Active period": "Period",
    "Active today": "Today",
    "Total clicks": "Clicks",
    "Movie clicks": "Movies",
    "Series clicks": "Series",
  };

  if (compactLabels[label]) return compactLabels[label];
  return label.length > 12 ? `${label.slice(0, 11)}...` : label;
}

function formatChartTooltip(value: unknown, name: unknown) {
  return [formatChartValue(value), String(name)];
}

function formatMediaTooltip(value: unknown, name: unknown) {
  return [formatChartValue(value), formatMediaType(String(name))];
}

function totalCount<T extends { total_count?: number }>(items: T[] | undefined) {
  return Number(items?.[0]?.total_count || items?.length || 0);
}

function moreCount<T extends { total_count?: number }>(items: T[] | undefined, visible = 5) {
  return Math.max(0, totalCount(items) - Math.min(items?.length || 0, visible));
}

function fullListHref(type: string, duration?: AdminDuration) {
  const params = new URLSearchParams();
  if (duration) params.set("duration", duration);
  const query = params.toString();
  return `/admin/leaderboards/${type}${query ? `?${query}` : ""}`;
}

function hasValues<T extends Record<string, unknown>>(data: T[] | undefined, keys: (keyof T)[]) {
  return Boolean(data?.some((item) => keys.some((key) => Number(item[key] || 0) > 0)));
}

function parseJsonArray(value: string | undefined, fallback: string[] = []) {
  if (!value) return fallback;
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === "string") : fallback;
  } catch {
    return fallback;
  }
}

function templateTypeLabel(value: ReportType) {
  return reportOptions.find((option) => option.id === value)?.label ?? value;
}

function downloadReport(type: ReportType, format: ReportFormat, options: { duration?: AdminDuration; sections?: string[]; templateId?: string | null } = {}) {
  const params = new URLSearchParams({ type, format });
  if (options.duration) params.set("duration", options.duration);
  if (options.sections?.length) params.set("sections", options.sections.join(","));
  if (options.templateId) params.set("templateId", options.templateId);
  const url = `/api/admin/reports?${params.toString()}`;
  const link = document.createElement("a");
  link.href = url;
  link.download = `jokaflix-${type}-report.${format}`;
  document.body.appendChild(link);
  link.click();
  link.remove();
}

function acknowledgeAction(label: string) {
  window.dispatchEvent(new CustomEvent("jokaflix-admin-action", { detail: { message: `${label} action is ready to connect to moderation workflow.` } }));
}

function useAnimatedPresence(open: boolean, delay = 260) {
  const [present, setPresent] = React.useState(open);

  React.useEffect(() => {
    if (open) {
      setPresent(true);
      return;
    }

    const timer = window.setTimeout(() => setPresent(false), delay);
    return () => window.clearTimeout(timer);
  }, [delay, open]);

  return present;
}

type SkeletonPanelKind = "chart" | "chart-wide" | "list" | "table" | "table-wide" | "form" | "form-wide" | "chat" | "heatmap" | "ranking-wide" | "health" | "profile-wide";

const pageSkeletonPanels: Record<SectionId, SkeletonPanelKind[]> = {
  overview: ["chart", "chart", "list", "list"],
  traffic: ["chart-wide", "chart-wide", "chart", "chart"],
  content: ["chart-wide", "chart", "list", "list"],
  users: ["list", "chart", "chart-wide", "list"],
  leaderboards: ["ranking-wide"],
  audit: ["heatmap", "table-wide"],
  reports: ["chart", "list", "table-wide"],
  campaign: ["form-wide", "list"],
  ai: ["chat"],
  settings: ["profile-wide", "form-wide"],
  feedback: ["table-wide"],
  "account-deletions": ["table-wide"],
  profile: ["profile-wide", "chart-wide", "chart", "list"],
};

function AdminSkeletonPanel({ kind }: { kind: SkeletonPanelKind }) {
  const isWide = kind.endsWith("-wide") || kind === "heatmap" || kind === "health";
  const rows = [0, 1, 2, 3, 4];

  return (
    <article className={`admin-dashboard-skeleton-panel is-${kind}`} aria-hidden="true">
      <header>
        <div className="admin-dashboard-skeleton-heading">
          <Skeleton className="admin-skeleton-kicker" />
          <Skeleton className="admin-skeleton-title" />
        </div>
        <Skeleton className="admin-skeleton-icon" />
      </header>
      {kind === "chart" || kind === "chart-wide" ? (
        <div className="admin-skeleton-chart-bars">
          {[34, 54, 44, 82, 63, 95, 48, 70, 28, 58, 76, 41].map((height, index) => (
            <Skeleton key={index} className="admin-skeleton-chart-bar" style={{ height: `${height}%` }} />
          ))}
        </div>
      ) : kind === "heatmap" ? (
        <div className="admin-skeleton-heatmap">
          {Array.from({ length: 84 }, (_, index) => <Skeleton key={index} />)}
        </div>
      ) : kind === "form" || kind === "form-wide" ? (
        <div className="admin-skeleton-form">
          {rows.slice(0, 4).map((row) => <Skeleton key={row} className="admin-skeleton-input" />)}
          <Skeleton className="admin-skeleton-action" />
        </div>
      ) : kind === "chat" ? (
        <div className="admin-skeleton-chat">
          <Skeleton /><Skeleton /><Skeleton /><Skeleton /><Skeleton />
          <Skeleton className="admin-skeleton-input" />
        </div>
      ) : kind === "health" ? (
        <div className="admin-skeleton-health-cards">{rows.slice(0, 3).map((row) => <Skeleton key={row} />)}</div>
      ) : kind === "profile-wide" ? (
        <div className="admin-skeleton-profile">
          <Skeleton className="admin-skeleton-avatar" />
          <div><Skeleton className="admin-skeleton-title" /><Skeleton className="admin-skeleton-kicker" /></div>
        </div>
      ) : (
        <div className={`admin-skeleton-rows ${kind === "ranking-wide" ? "is-ranking" : ""}`}>
          {rows.map((row) => (
            <div className="admin-skeleton-row" key={row}>
              <Skeleton className="admin-skeleton-row-mark" />
              <div><Skeleton /><Skeleton /></div>
              {kind === "ranking-wide" && <Skeleton className="admin-skeleton-row-value" />}
            </div>
          ))}
        </div>
      )}
      {isWide && <span className="sr-only">Wide dashboard panel loading</span>}
    </article>
  );
}

function AdminPageSkeleton({ section }: { section: SectionId }) {
  const isProfile = section === "profile";
  const showsTabs = ["users", "leaderboards", "reports"].includes(section);

  return (
    <section className={`admin-dashboard-skeleton is-${section}`} role="status" aria-label={`Loading ${section} dashboard`}>
      {section === "overview" && (
        <div className="admin-dashboard-skeleton-hero">
          <div><Skeleton className="admin-skeleton-kicker" /><Skeleton className="admin-skeleton-hero-title" /><Skeleton className="admin-skeleton-hero-copy" /></div>
          <Skeleton className="admin-skeleton-hero-art" />
        </div>
      )}
      {isProfile && <AdminSkeletonPanel kind="profile-wide" />}
      {!isProfile && <div className="admin-dashboard-skeleton-stats">{[0, 1, 2, 3].map((item) => <div key={item}><Skeleton className="admin-skeleton-kicker" /><Skeleton className="admin-skeleton-stat" /><Skeleton className="admin-skeleton-kicker" /></div>)}</div>}
      {showsTabs && <div className="admin-dashboard-skeleton-tabs">{[0, 1, 2, 3].map((item) => <Skeleton key={item} />)}</div>}
      <div className="admin-dashboard-skeleton-grid">
        {pageSkeletonPanels[section].map((kind, index) => <AdminSkeletonPanel key={`${kind}-${index}`} kind={kind} />)}
      </div>
    </section>
  );
}

function EmptyChart({ label }: { label: string }) {
  return <div className="admin-console-empty">{label}</div>;
}

function Panel({
  title,
  kicker,
  icon: Icon,
  children,
  className = "",
  action,
}: {
  title: string;
  kicker: string;
  icon?: LucideIcon;
  children: React.ReactNode;
  className?: string;
  action?: React.ReactNode;
}) {
  return (
    <article className={`admin-console-panel ${className}`}>
      <div className="admin-console-panel-heading">
        <div>
          <p className="section-kicker">{kicker}</p>
          <h2>{title}</h2>
        </div>
        <div className="admin-console-panel-heading-actions">
          {action}
          {Icon && <Icon />}
        </div>
      </div>
      {children}
    </article>
  );
}

function ChartBox({ children, tall = false }: { children: React.ReactNode; tall?: boolean }) {
  return <div className={`admin-console-chart ${tall ? "is-tall" : ""}`}>{children}</div>;
}

function AdminProfileChartCard({
  title,
  kicker,
  icon: Icon,
  children,
  wide = false,
}: {
  title: string;
  kicker: string;
  icon: LucideIcon;
  children: React.ReactNode;
  wide?: boolean;
}) {
  return (
    <article className={`admin-profile-chart-card ${wide ? "is-wide" : ""}`}>
      <header>
        <div>
          <p>{kicker}</p>
          <h3>{title}</h3>
        </div>
        <Icon aria-hidden="true" />
      </header>
      {children}
    </article>
  );
}

export function StatCard({ label, value, detail, icon: Icon }: { label: string; value: string; detail: string; icon: LucideIcon }) {
  return (
    <article className="admin-console-stat">
      <span>
        <Icon />
      </span>
      <p>{label}</p>
      <strong>{value}</strong>
      <small>{detail}</small>
    </article>
  );
}

type DashboardMetric = { label: string; value: string; detail: string };

export function DashboardStatStrip({ metrics }: { metrics: DashboardMetric[] }) {
  return (
    <section className="admin-console-stat-grid admin-console-tonge-stats" aria-label="Dashboard summary">
      {metrics.map((metric) => (
        <article className="admin-console-tonge-stat" key={metric.label}>
          <span>{metric.label}</span>
          <strong>{metric.value}</strong>
          <small>{metric.detail}</small>
        </article>
      ))}
    </section>
  );
}

function DashboardWelcomeHero() {
  return (
    <section className="admin-dashboard-welcome">
      <div>
        <p className="section-kicker">A better way to see the story</p>
        <h2>Your JokaFlix platform, all in one view.</h2>
        <p>Track what people watch, see who is tuning in, and keep every part of JokaFlix moving.</p>
      </div>
      <div className="admin-dashboard-welcome-art" aria-hidden="true" />
    </section>
  );
}

function DashboardWeeklyBars({
  title,
  detail,
  points,
  formatValue = formatNumber,
}: {
  title: string;
  detail: string;
  points: { label: string; value: number }[];
  formatValue?: (value: number) => string;
}) {
  const visiblePoints = points.slice(-7);
  const total = visiblePoints.reduce((sum, point) => sum + Math.max(0, point.value), 0);
  const gradientId = `overview-area-${React.useId().replace(/:/g, "")}`;

  return (
    <article className="admin-dashboard-weekly-card">
      <header>
        <div>
          <h3>{title}</h3>
          <p>{detail}</p>
        </div>
        <strong>{formatValue(total)}</strong>
      </header>
      {visiblePoints.length ? (
        <ChartContainer config={dashboardChartConfig} className="admin-shadcn-chart admin-dashboard-weekly-chart">
          <AreaChart data={visiblePoints} accessibilityLayer>
            <defs>
              <linearGradient id={gradientId} x1="0" x2="0" y1="0" y2="1">
                <stop offset="5%" stopColor="var(--color-value)" stopOpacity={0.48} />
                <stop offset="95%" stopColor="var(--color-value)" stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} />
            <XAxis dataKey="label" tickLine={false} axisLine={false} tickMargin={8} />
            <YAxis hide domain={[0, "dataMax"]} />
            <ChartTooltip content={<ChartTooltipContent formatter={(value) => [formatValue(Number(value) || 0), title]} />} />
            <Area type="monotone" dataKey="value" stroke="var(--color-value)" strokeWidth={3} fill={`url(#${gradientId})`} />
          </AreaChart>
        </ChartContainer>
      ) : (
        <div className="admin-dashboard-weekly-empty">Weekly activity will appear here.</div>
      )}
    </article>
  );
}

function dashboardMetrics(section: SectionId, data: AnalyticsData | null): DashboardMetric[] {
  const summary = data?.summary;
  const topMovie = data?.topMovies?.[0];
  const topSeries = data?.topSeries?.[0];
  const topCategory = data?.bestCategories?.[0];
  const topViewer = data?.leaderboard?.[0];
  const auditCount = data?.auditLogs?.length ?? 0;
  const activityCount = (data?.auditHeatmap ?? []).reduce((sum, item) => sum + item.value, 0);
  const activeAuditDays = new Set((data?.auditHeatmap ?? []).filter((item) => item.value > 0).map((item) => item.dow)).size;
  const totalActivity = summary?.totalClicks30Days ?? 0;
  const activeRate = summary?.totalUsers ? Math.round(((summary.active30Days || 0) / summary.totalUsers) * 100) : 0;

  const metric = (label: string, value: string | number, detail: string): DashboardMetric => ({
    label,
    value: typeof value === "number" ? formatNumber(value) : value,
    detail,
  });

  switch (section) {
    case "overview":
      return [
        metric("Clicks today", summary?.clicksToday ?? 0, "movie and series opens"),
        metric("Active today", summary?.activeToday ?? 0, "users and guest sessions"),
        metric("30 day clicks", totalActivity, `${formatNumber(summary?.clicksPerActiveUser)} per active user`),
        metric("Total users", summary?.totalUsers ?? 0, `${formatNumber(summary?.registeredToday)} joined today`),
      ];
    case "traffic":
      return [
        metric("Clicks today", summary?.clicksToday ?? 0, "all tracked opens"),
        metric("Online now", summary?.onlineNow ?? 0, "active sessions"),
        metric("Active users", summary?.active30Days ?? 0, "last 30 days"),
        metric("Clicks per active", summary?.clicksPerActiveUser ?? 0, "last 30 days"),
      ];
    case "content":
      return [
        metric("Movies reached", summary?.moviesTouched30Days ?? 0, `${formatNumber(summary?.movieClicks30Days)} clicks`),
        metric("Series reached", summary?.seriesTouched30Days ?? 0, `${formatNumber(summary?.seriesClicks30Days)} clicks`),
        metric("Movie opens", topMovie?.clicks ?? 0, topMovie?.title ?? "no ranked title yet"),
        metric("Category opens", topCategory?.clicks ?? 0, topCategory?.category ?? "no category data yet"),
      ];
    case "users":
      return [
        metric("Total users", summary?.totalUsers ?? 0, `${formatNumber(summary?.registeredToday)} joined today`),
        metric("Online now", summary?.onlineNow ?? 0, "active sessions"),
        metric("Active today", summary?.activeToday ?? 0, "users and guest sessions"),
        metric("30 day active", summary?.active30Days ?? 0, `${formatNumber(summary?.clicksPerActiveUser)} clicks per active`),
      ];
    case "leaderboards":
      return [
        metric("Movie leader", topMovie?.clicks ?? 0, topMovie?.title ?? "no ranked title yet"),
        metric("Series leader", topSeries?.clicks ?? 0, topSeries?.title ?? "no ranked title yet"),
        metric("Category leader", topCategory?.clicks ?? 0, topCategory?.category ?? "no category data yet"),
        metric("Viewer leader", topViewer?.clicks ?? 0, topViewer?.label ?? "no viewer data yet"),
      ];
    case "audit":
      return [
        metric("Recent events", auditCount, "events in this period"),
        metric("Active days", activeAuditDays, "with recorded activity"),
        metric("Event activity", activityCount, "events in the weekly map"),
        metric("Tracked clicks", totalActivity, "last 30 days"),
      ];
    case "reports":
      return [
        metric("All reports", data?.reportHistory?.length ?? 0, "generated reports"),
        metric("Ready", data?.reportHistory?.length ?? 0, "available to download"),
        metric("PDF", (data?.reportHistory ?? []).filter((item) => item.format === "pdf").length, "document exports"),
        metric("CSV", (data?.reportHistory ?? []).filter((item) => item.format === "csv").length, "data exports"),
      ];
    case "campaign":
      return [
        metric("Reachable users", summary?.totalUsers ?? 0, "registered accounts"),
        metric("Active audience", summary?.active30Days ?? 0, "active in 30 days"),
        metric("Movie picks", data?.topMovies?.length ?? 0, "available for campaigns"),
        metric("Series picks", data?.topSeries?.length ?? 0, "available for campaigns"),
      ];
    case "ai":
      return [
        metric("Audience records", summary?.totalUsers ?? 0, "users in analytics"),
        metric("Tracked activity", totalActivity, "clicks in 30 days"),
        metric("Content signals", (data?.topMovies?.length ?? 0) + (data?.topSeries?.length ?? 0), "ranked titles available"),
        metric("Category signals", data?.bestCategories?.length ?? 0, "categories available"),
      ];
    case "settings":
      return [
        metric("Audience active", `${activeRate}%`, "users active in 30 days"),
        metric("Movie share", `${summary?.totalClicks30Days ? Math.round(((summary.movieClicks30Days || 0) / summary.totalClicks30Days) * 100) : 0}%`, "of tracked clicks"),
        metric("Series share", `${summary?.totalClicks30Days ? Math.round(((summary.seriesClicks30Days || 0) / summary.totalClicks30Days) * 100) : 0}%`, "of tracked clicks"),
        metric("Tracked clicks", totalActivity, "last 30 days"),
      ];
    case "feedback":
    case "account-deletions":
      return [];
    case "profile":
      return [
        metric("Online now", summary?.onlineNow ?? 0, "active platform sessions"),
        metric("Active today", summary?.activeToday ?? 0, "users and guest sessions"),
        metric("30 day clicks", totalActivity, "tracked platform opens"),
        metric("Active audience", summary?.active30Days ?? 0, "users in 30 days"),
      ];
  }
}

function PreviewFooter({ remaining, href }: { remaining: number; href: string }) {
  if (remaining <= 0) return null;

  return (
    <div className="admin-console-preview-footer">
      <Link href={href}>View all</Link>
    </div>
  );
}

function RankingList({ items, maxItems = 5 }: { items: { label: string; meta: string; clicks: number }[]; maxItems?: number }) {
  const visibleItems = items.slice(0, maxItems);
  return (
    <ol className="admin-console-ranking">
      {visibleItems.map((item, index) => (
        <li key={`${item.label}-${index}`}>
          <span>{String(index + 1).padStart(2, "0")}</span>
          <div>
            <strong>{item.label}</strong>
            <p>{item.meta}</p>
          </div>
          <b>{formatNumber(item.clicks)}</b>
        </li>
      ))}
      {!visibleItems.length && <li className="admin-console-empty-list">No activity tracked yet.</li>}
    </ol>
  );
}

function RankedTitleCards({ items, mediaType, onSelect }: { items: TitleRank[]; mediaType: "movie" | "tv"; onSelect?: (item: TitleRank, mediaType: "movie" | "tv") => void }) {
  const [artwork, setArtwork] = React.useState<Record<string, string>>({});

  React.useEffect(() => {
    let cancelled = false;
    const needsArtwork = items.slice(0, 10).filter((item) => item.tmdb_id && !item.backdrop_path && !item.poster_path);
    if (!needsArtwork.length) {
      setArtwork({});
      return;
    }

    void Promise.all(needsArtwork.map(async (item) => {
      try {
        const path = await fetchCampaignCover({ ...item, type: mediaType });
        return [String(item.tmdb_id), path] as const;
      } catch {
        return [String(item.tmdb_id), ""] as const;
      }
    })).then((entries) => {
      if (!cancelled) setArtwork(Object.fromEntries(entries.filter(([, path]) => path)));
    });

    return () => { cancelled = true; };
  }, [items, mediaType]);

  return (
    <div className="movie-strip ranked-movie-strip admin-dashboard-ranked-strip">
      {items.slice(0, 10).map((item, index) => {
        const movie: TrendingMovie = {
          name: mediaType === "tv" ? item.title : undefined,
          original_name: false,
          first_air_date: undefined,
          backdrop_path: item.backdrop_path || artwork[String(item.tmdb_id)] || "",
          id: Number(item.tmdb_id) || 0,
          title: item.title,
          original_title: item.title,
          overview: "",
          poster_path: item.poster_path || artwork[String(item.tmdb_id)] || "",
          media_type: mediaType,
          adult: false,
          original_language: "",
          genre_ids: [],
          popularity: 0,
          release_date: "",
          video: false,
          vote_average: 0,
          vote_count: 0,
        };

        return (
          <MovieCard
            key={`${mediaType}-${item.tmdb_id || item.title}`}
            movie={movie}
            index={index}
            source="Admin dashboard"
            ranked
            subtitle={`${formatNumber(item.clicks)} views`}
            hrefOverride={item.tmdb_id ? `/admin?section=content&mediaType=${mediaType}&tmdbId=${encodeURIComponent(item.tmdb_id)}&title=${encodeURIComponent(item.title)}` : `/admin?section=content`}
            trackClick={false}
            onNavigate={() => onSelect?.(item, mediaType)}
          />
        );
      })}
      {!items.length && <div className="admin-console-empty-list">No activity tracked yet.</div>}
    </div>
  );
}

type TableColumn<T> = {
  key: string;
  header: string;
  render: (item: T) => React.ReactNode;
};

type TableAction = {
  label: string;
  icon: LucideIcon;
  onClick: () => void;
};

export function AdminDropdown<T extends string>({
  label,
  showLabel = true,
  value,
  options,
  onChange,
  disabled = false,
}: {
  label?: string;
  showLabel?: boolean;
  value: T;
  options: { id: T; label: string }[];
  onChange: (value: T) => void;
  disabled?: boolean;
}) {
  const selectedLabel = options.find((option) => option.id === value)?.label ?? value;

  return (
    <label className="admin-console-dropdown-field">
      {label && showLabel && <span>{label}</span>}
      <DropdownMenu>
        <DropdownMenuTrigger asChild disabled={disabled}>
          <button type="button" className="admin-console-dropdown-trigger" disabled={disabled} aria-label={label ? `${label} filter` : undefined}>
            <span>{selectedLabel}</span>
            <ChevronDown />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent className="admin-console-dropdown-content" align="start">
          <DropdownMenuRadioGroup value={value} onValueChange={(nextValue) => onChange(nextValue as T)}>
            {options.map((option) => (
              <DropdownMenuRadioItem className="admin-console-dropdown-item" value={option.id} key={option.id}>
                {option.label}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuContent>
      </DropdownMenu>
    </label>
  );
}

function CampaignUserSelect({
  users,
  selectedIds,
  onChange,
  disabled = false,
}: {
  users: UserDirectoryItem[];
  selectedIds: string[];
  onChange: (ids: string[]) => void;
  disabled?: boolean;
}) {
  const [query, setQuery] = React.useState("");
  const selectedUsers = users.filter((user) => selectedIds.includes(user.id));
  const filteredUsers = users.filter((user) => {
    const haystack = `${user.label} ${user.email} ${user.role}`.toLowerCase();
    return haystack.includes(query.trim().toLowerCase());
  });

  const toggleUser = (userId: string) => {
    onChange(selectedIds.includes(userId) ? selectedIds.filter((id) => id !== userId) : [...selectedIds, userId]);
  };

  return (
    <label className="admin-console-dropdown-field campaign-recipient-select">
      <span>Selected members</span>
      <DropdownMenu>
        <DropdownMenuTrigger asChild disabled={disabled}>
          <button type="button" className="admin-console-dropdown-trigger" disabled={disabled}>
            <span>{selectedIds.length ? `${selectedIds.length} member${selectedIds.length === 1 ? "" : "s"} selected` : "Choose members"}</span>
            <ChevronDown />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent className="admin-console-dropdown-content campaign-recipient-dropdown" align="start">
          <div className="campaign-recipient-search">
            <Search />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              onKeyDown={(event) => event.stopPropagation()}
              placeholder="Search users..."
            />
          </div>
          <div className="campaign-recipient-list">
            {filteredUsers.map((user) => (
              <button
                type="button"
                className={`campaign-recipient-option ${selectedIds.includes(user.id) ? "is-selected" : ""}`}
                key={user.id}
                onClick={() => toggleUser(user.id)}
              >
                <span>{selectedIds.includes(user.id) ? <CheckCircle2 /> : <User />}</span>
                <strong>{user.label}</strong>
                <small>{user.email}</small>
              </button>
            ))}
            {!filteredUsers.length && <p className="campaign-recipient-empty">No users match that search.</p>}
          </div>
        </DropdownMenuContent>
      </DropdownMenu>
      {selectedUsers.length > 0 && (
        <div className="campaign-recipient-chips">
          {selectedUsers.slice(0, 4).map((user) => (
            <button type="button" key={user.id} onClick={() => toggleUser(user.id)}>
              {user.label}
              <X />
            </button>
          ))}
          {selectedUsers.length > 4 && <span>+{selectedUsers.length - 4} more</span>}
        </div>
      )}
    </label>
  );
}

export function AdminAccountMenu({ admin, onViewProfile }: { admin: AdminUser; onViewProfile: () => void }) {
  const [avatarUrl, setAvatarUrl] = React.useState<string | null>(null);
  const displayName = admin.username || admin.name || admin.email || "JokaFlix Admin";
  const initials = displayName.trim().slice(0, 1).toUpperCase() || "J";
  const email = admin.email || "No email";

  React.useEffect(() => { void fetch("/api/me", { credentials: "include", cache: "no-store" }).then((response) => response.json()).then((payload) => setAvatarUrl(payload.profile?.avatar_url || payload.user?.image || null)).catch(() => undefined); }, []);

  const handleLogout = async () => {
    const result = await authClient.signOut();
    if (result.error) {
      toast.error(result.error.message || "Could not sign out");
      return;
    }
    notifyAuthChanged({ signedOut: true, user: null, profile: null });
    window.location.replace("/signin");
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button type="button" className="admin-console-avatar-trigger" aria-label="Admin account menu">
          {avatarUrl ? <img src={avatarUrl} alt="" /> : <span>{initials}</span>}
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" sideOffset={10} className="admin-console-account-menu">
        <DropdownMenuLabel className="admin-console-account-label">
          <span>{displayName}</span>
          <small>{email}</small>
          <em>{admin.role}</em>
        </DropdownMenuLabel>
        <DropdownMenuSeparator className="admin-console-account-separator" />
        <DropdownMenuItem className="admin-console-account-item" onClick={onViewProfile}>
          <User />
          View profile
        </DropdownMenuItem>
        <DropdownMenuItem className="admin-console-account-item is-danger" onClick={() => void handleLogout()}>
          <LogOut />
          Logout
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function TableActionMenu({ actions }: { actions: TableAction[] }) {
  const [open, setOpen] = React.useState(false);

  return (
    <div className="admin-console-action-menu">
      <button type="button" onClick={() => setOpen((value) => !value)} aria-label="Open row actions">
        <MoreVertical />
      </button>
      {open && (
        <div role="menu">
          {actions.map(({ label, icon: Icon, onClick }) => (
            <button
              key={label}
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false);
                onClick();
              }}
            >
              <Icon />
              {label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function AdminActionModal() {
  const [message, setMessage] = React.useState<string | null>(null);
  const [visibleMessage, setVisibleMessage] = React.useState<string | null>(null);
  const modalPresent = useAnimatedPresence(Boolean(message));

  React.useEffect(() => {
    const handleAction = (event: Event) => {
      const detail = (event as CustomEvent<{ message?: string }>).detail;
      const nextMessage = detail?.message || "Action is ready to connect to moderation workflow.";
      setVisibleMessage(nextMessage);
      setMessage(nextMessage);
    };

    window.addEventListener("jokaflix-admin-action", handleAction);
    return () => window.removeEventListener("jokaflix-admin-action", handleAction);
  }, []);

  React.useEffect(() => {
    if (!modalPresent) setVisibleMessage(null);
  }, [modalPresent]);

  const closeModal = () => setMessage(null);

  if (!modalPresent || !visibleMessage) return null;

  return (
    <div className={`admin-console-modal-layer ${message ? "is-open" : "is-closing"}`} role="presentation">
      <button type="button" className="admin-console-modal-backdrop" onClick={closeModal} aria-label="Close action message" />
      <section className="admin-console-confirm-modal" role="dialog" aria-modal="true" aria-labelledby="admin-action-modal-title">
        <header>
          <span>
            <CheckCircle2 />
          </span>
          <div>
            <p className="section-kicker">Action</p>
            <h2 id="admin-action-modal-title">Workflow notice</h2>
          </div>
        </header>
        <p>{visibleMessage}</p>
        <footer>
          <button type="button" className="is-primary" onClick={closeModal}>Done</button>
        </footer>
      </section>
    </div>
  );
}

export function PaginatedTable<T>({
  rows,
  columns,
  getRowKey,
  emptyLabel,
  emptyDescription,
  emptyIcon: EmptyIcon,
  renderActions,
  pageSize = 10,
}: {
  rows: T[];
  columns: TableColumn<T>[];
  getRowKey: (item: T) => string;
  emptyLabel: string;
  emptyDescription?: string;
  emptyIcon?: LucideIcon;
  renderActions?: (item: T) => TableAction[];
  pageSize?: number;
}) {
  const [page, setPage] = React.useState(1);
  const [search, setSearch] = React.useState("");
  const filteredRows = React.useMemo(() => {
    const normalized = search.trim().toLowerCase();
    if (!normalized) return rows;
    return rows.filter((row) => JSON.stringify(row).toLowerCase().includes(normalized));
  }, [rows, search]);
  const pageCount = Math.max(1, Math.ceil(filteredRows.length / pageSize));
  const safePage = Math.min(page, pageCount);
  const pageRows = filteredRows.slice((safePage - 1) * pageSize, safePage * pageSize);

  React.useEffect(() => {
    setPage(1);
  }, [rows, pageSize, search]);

  return (
    <div>
      <div className="admin-console-table-toolbar">
        <label className="admin-console-table-search"><Search /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search table" aria-label="Search table" /></label>
        <span>{filteredRows.length.toLocaleString()} records</span>
      </div>
      <div className="admin-console-table-wrap">
        <table className="admin-console-table">
          <thead>
            <tr>
              {columns.map((column) => (
                <th key={column.key}>{column.header}</th>
              ))}
              {renderActions && <th>Actions</th>}
            </tr>
          </thead>
          <tbody>
            {pageRows.map((row) => (
              <tr key={getRowKey(row)}>
                {columns.map((column) => (
                  <td key={column.key}>{column.render(row)}</td>
                ))}
                {renderActions && (
                  <td>
                    <TableActionMenu actions={renderActions(row)} />
                  </td>
                )}
              </tr>
            ))}
            {!filteredRows.length && (
              <tr>
                <td className="admin-console-table-empty" colSpan={columns.length + (renderActions ? 1 : 0)}>
                  {search.trim() || EmptyIcon ? (
                    <div className="admin-console-empty-state is-table-empty">
                      <span className="admin-console-empty-state-icon">{search.trim() ? <Search aria-hidden="true" /> : EmptyIcon ? <EmptyIcon aria-hidden="true" /> : null}</span>
                      <strong>{search.trim() ? "No matching records" : emptyLabel}</strong>
                      {(search.trim() || emptyDescription) && <small>{search.trim() ? "Try a different search term or clear your search." : emptyDescription}</small>}
                    </div>
                  ) : emptyLabel}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <div className="admin-console-pagination">
        <span>
          Showing {filteredRows.length ? (safePage - 1) * pageSize + 1 : 0}-{Math.min(safePage * pageSize, filteredRows.length)} of {filteredRows.length}
        </span>
        <div>
          <button type="button" onClick={() => setPage((value) => Math.max(1, value - 1))} disabled={safePage <= 1}>
            Previous
          </button>
          <strong>{safePage} / {pageCount}</strong>
          <button type="button" onClick={() => setPage((value) => Math.min(pageCount, value + 1))} disabled={safePage >= pageCount}>
            Next
          </button>
        </div>
      </div>
    </div>
  );
}

function CategoryBars({ items, maxItems = 5 }: { items: CategoryRank[]; maxItems?: number }) {
  const visibleItems = items.slice(0, maxItems);

  return (
    visibleItems.length ? (
      <ChartContainer config={dashboardChartConfig} className="admin-shadcn-chart admin-console-category-chart">
        <BarChart data={visibleItems} layout="vertical" barCategoryGap="5%" barGap={1} margin={{ left: 0, right: 18, top: 0, bottom: 0 }}>
          <CartesianGrid stroke="rgba(255,255,255,0.08)" horizontal={false} />
          <XAxis type="number" stroke="rgba(255,255,255,0.58)" tickLine={false} axisLine={false} allowDecimals={false} tickFormatter={formatChartValue} />
          <YAxis type="category" dataKey="category" stroke="rgba(255,255,255,0.72)" tickLine={false} axisLine={false} width={140} />
          <ChartTooltip content={<ChartTooltipContent formatter={formatChartTooltip} />} contentStyle={tooltipStyle} />
          <Bar dataKey="clicks" fill="var(--color-clicks)" radius={[0, 8, 8, 0]} />
        </BarChart>
      </ChartContainer>
    ) : (
      <div className="admin-console-empty-list">No category activity tracked yet.</div>
    )
  );
}

export function AdminSidenav({
  activeSection,
  collapsed,
  mobileOpen,
  setActiveSection,
  setMobileOpen,
}: {
  activeSection: SectionId;
  collapsed: boolean;
  mobileOpen: boolean;
  setActiveSection: (section: SectionId) => void;
  setCollapsed?: (value: boolean) => void;
  setMobileOpen: (value: boolean) => void;
}) {
  const handleSelect = (section: SectionId) => {
    setActiveSection(section);
    setMobileOpen(false);
  };

  return (
    <>
      <button
        type="button"
        className={`admin-console-mobile-backdrop ${mobileOpen ? "is-visible" : ""}`}
        onClick={() => setMobileOpen(false)}
        aria-label="Close admin navigation"
        tabIndex={mobileOpen ? 0 : -1}
      />
      <aside className={`admin-console-sidenav ${collapsed ? "is-collapsed" : ""} ${mobileOpen ? "is-mobile-open" : ""}`}>
        <div className="admin-console-brand">
          <span>
            <img src="/jokaflix-mark.png" alt="JokaFlix" />
          </span>
          <div>
            <strong>JokaFlix</strong>
            <p>Admin Console</p>
          </div>
          <button type="button" className="admin-console-drawer-close" onClick={() => setMobileOpen(false)} aria-label="Close admin navigation">
            <X />
          </button>
        </div>
        <nav aria-label="Admin pages">
          {navItems.map(({ id, label, icon: Icon }) => (
            <button
              type="button"
              key={id}
              className={activeSection === id ? "is-active" : ""}
              onClick={() => handleSelect(id)}
              aria-label={label}
              data-tooltip={label}
            >
              <Icon />
              <span>{label}</span>
            </button>
          ))}
        </nav>
      </aside>
    </>
  );
}

function OverviewPage({ data, onSelectTitle }: { data: AnalyticsData | null; onSelectTitle: (item: TitleRank, mediaType: "movie" | "tv") => void }) {
  const clickPoints = (data?.weeklyTrend ?? []).slice(-7).map((point) => ({ label: point.day, value: point.clicks }));
  const audiencePoints = (data?.activeUsers ?? []).slice(-7).map((point) => ({ label: point.day, value: point.users }));

  return (
    <section className="admin-console-grid admin-dashboard-overview-grid">
      <DashboardWeeklyBars title="Content views this week" detail="Daily movie and series opens" points={clickPoints} />
      <DashboardWeeklyBars title="Active viewers" detail="Unique viewers by day" points={audiencePoints} />
      <Panel title="Most watched movies" kicker="Top titles" className="is-wide" action={<Link className="admin-console-view-all" href={fullListHref("movies", data?.period.duration)}>View all <ChevronRight aria-hidden="true" /></Link>}>
        <RankedTitleCards items={data?.topMovies ?? []} mediaType="movie" onSelect={onSelectTitle} />
      </Panel>
      <Panel title="Most watched series" kicker="Top series" className="is-wide" action={<Link className="admin-console-view-all" href={fullListHref("series", data?.period.duration)}>View all <ChevronRight aria-hidden="true" /></Link>}>
        <RankedTitleCards items={data?.topSeries ?? []} mediaType="tv" onSelect={onSelectTitle} />
      </Panel>
    </section>
  );
}

function TrafficPage({ data }: { data: AnalyticsData | null }) {
  const hasHourly = hasValues(data?.clickTrend, ["clicks"]);
  const hasActiveUsers = hasValues(data?.activeUsers, ["users"]);

  return (
    <section className="admin-console-grid">
      <Panel title="Today by Hour" kicker="Clicks" icon={BarChart3} className="is-wide">
        <ChartBox tall={hasHourly}>
          {hasHourly ? (
            <ChartContainer config={dashboardChartConfig} className="admin-shadcn-chart">
              <AreaChart data={data?.clickTrend ?? []}>
                <defs>
                  <linearGradient id="adminHourlyFill" x1="0" x2="0" y1="0" y2="1">
                    <stop offset="5%" stopColor="var(--color-clicks)" stopOpacity={0.72} />
                    <stop offset="95%" stopColor="var(--color-clicks)" stopOpacity={0.04} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="rgba(255,255,255,0.08)" vertical={false} />
                <XAxis dataKey="label" stroke="rgba(255,255,255,0.58)" tickLine={false} axisLine={false} minTickGap={20} />
                <YAxis stroke="rgba(255,255,255,0.58)" tickLine={false} axisLine={false} allowDecimals={false} tickFormatter={formatChartValue} width={38} />
                <ChartTooltip content={<ChartTooltipContent formatter={formatChartTooltip} />} contentStyle={tooltipStyle} />
                <Area type="monotone" dataKey="clicks" stroke="var(--color-clicks)" strokeWidth={3} fill="url(#adminHourlyFill)" />
              </AreaChart>
            </ChartContainer>
          ) : (
            <EmptyChart label="Hourly click data appears after today’s first interaction." />
          )}
        </ChartBox>
      </Panel>

      <Panel title="Daily Active Users" kicker="Uptime" icon={Users} className="is-wide">
        <ChartBox>
          {hasActiveUsers ? (
            <ChartContainer config={dashboardChartConfig} className="admin-shadcn-chart">
              <LineChart data={data?.activeUsers ?? []}>
                <CartesianGrid stroke="rgba(255,255,255,0.08)" vertical={false} />
                <XAxis dataKey="day" stroke="rgba(255,255,255,0.58)" tickLine={false} axisLine={false} />
                <YAxis stroke="rgba(255,255,255,0.58)" tickLine={false} axisLine={false} allowDecimals={false} tickFormatter={formatChartValue} width={34} />
                <ChartTooltip content={<ChartTooltipContent formatter={formatChartTooltip} />} contentStyle={tooltipStyle} />
                <Line type="monotone" dataKey="users" stroke="var(--color-users)" strokeWidth={3} dot={{ r: 4 }} />
              </LineChart>
            </ChartContainer>
          ) : (
            <EmptyChart label="Daily active users build from visit activity." />
          )}
        </ChartBox>
      </Panel>

      <Panel title="Movies vs Series" kicker="14 days" icon={Tv}>
        <ChartBox>
          {hasValues(data?.weeklyTrend, ["movies", "series"]) ? (
            <ChartContainer config={dashboardChartConfig} className="admin-shadcn-chart">
              <AreaChart data={data?.weeklyTrend ?? []}>
                <CartesianGrid stroke="rgba(255,255,255,0.08)" vertical={false} />
                <XAxis dataKey="day" stroke="rgba(255,255,255,0.58)" tickLine={false} axisLine={false} />
                <YAxis stroke="rgba(255,255,255,0.58)" tickLine={false} axisLine={false} allowDecimals={false} tickFormatter={formatChartValue} width={34} />
                <ChartTooltip content={<ChartTooltipContent formatter={formatChartTooltip} />} contentStyle={tooltipStyle} />
                <ChartLegend />
                <Area type="monotone" dataKey="movies" fill="var(--color-clicks)" fillOpacity={0.18} stroke="var(--color-clicks)" strokeWidth={3} />
                <Area type="monotone" dataKey="series" fill="var(--color-series)" fillOpacity={0.14} stroke="var(--color-series)" strokeWidth={3} />
              </AreaChart>
            </ChartContainer>
          ) : (
            <EmptyChart label="Movie and series trends appear after content opens." />
          )}
        </ChartBox>
      </Panel>
    </section>
  );
}

function ContentPage({ data, onSelectTitle }: { data: AnalyticsData | null; onSelectTitle: (item: TitleRank, mediaType: "movie" | "tv") => void }) {
  return (
    <section className="admin-console-grid">
      <Panel title="Most loved movies" kicker="Top titles" icon={Film} className="is-wide" action={<Link className="admin-console-view-all" href={fullListHref("movies", data?.period.duration)}>View all <ChevronRight aria-hidden="true" /></Link>}>
        <RankedTitleCards items={data?.topMovies ?? []} mediaType="movie" onSelect={onSelectTitle} />
      </Panel>

      <Panel title="Most loved series" kicker="Top series" icon={Tv} className="is-wide" action={<Link className="admin-console-view-all" href={fullListHref("series", data?.period.duration)}>View all <ChevronRight aria-hidden="true" /></Link>}>
        <RankedTitleCards items={data?.topSeries ?? []} mediaType="tv" onSelect={onSelectTitle} />
      </Panel>

      <Panel title="Best Categories" kicker="Discovery" icon={Tags} className="is-wide">
        <CategoryBars items={data?.bestCategories ?? []} />
        <PreviewFooter remaining={moreCount(data?.bestCategories)} href={fullListHref("genres", data?.period.duration)} />
      </Panel>

      <Panel title="Content Reach" kicker="30 days" icon={Heart} className="is-wide">
        <div className="admin-console-meter-grid">
          <StatCard label="Movies touched" value={formatNumber(data?.summary.moviesTouched30Days)} detail={`${formatNumber(data?.summary.movieClicks30Days)} clicks`} icon={Film} />
          <StatCard label="Series touched" value={formatNumber(data?.summary.seriesTouched30Days)} detail={`${formatNumber(data?.summary.seriesClicks30Days)} clicks`} icon={Tv} />
        </div>
      </Panel>
    </section>
  );
}

type TitleAnalyticsPayload = {
  title: { name: string; description: string; posterPath: string | null; backdropPath: string | null; runtime: number | null; seasons: number | null };
  mediaType: "movie" | "tv";
  stats: { clicks: number; uniqueViewers: number; registeredViewers: number; guestViewers: number; totalProgressSeconds: number; savedPlaybackRows: number };
  viewers: { id: string; label: string; clicks: number; progress_seconds: number; last_seen: string | null }[];
};

function formatPlaybackTime(seconds: number) {
  const hours = Math.floor(Math.max(0, seconds) / 3600);
  const minutes = Math.floor((Math.max(0, seconds) % 3600) / 60);
  if (hours >= 24) return `${Math.floor(hours / 24)}d ${hours % 24}h`;
  if (hours) return `${hours}h ${minutes}m`;
  return `${minutes}m`;
}

function TitleAnalyticsPage({ selectedTitle, onBack }: { selectedTitle: SelectedAdminTitle; onBack: () => void }) {
  const [payload, setPayload] = React.useState<TitleAnalyticsPayload | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState("");

  React.useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError("");
    void fetch(`/api/admin/title-analytics?mediaType=${selectedTitle.mediaType}&tmdbId=${encodeURIComponent(selectedTitle.tmdbId)}&title=${encodeURIComponent(selectedTitle.title)}`, { credentials: "include", cache: "no-store", signal: controller.signal })
      .then(async (response) => {
        const result = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(result?.error || "Unable to load title analytics");
        setPayload(result as TitleAnalyticsPayload);
      })
      .catch((fetchError) => { if (!controller.signal.aborted) setError(fetchError instanceof Error ? fetchError.message : "Unable to load title analytics"); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [selectedTitle.mediaType, selectedTitle.tmdbId, selectedTitle.title]);

  const title = payload?.title;
  const stats = payload?.stats;
  const backdrop = title?.backdropPath ? `https://image.tmdb.org/t/p/w1280${title.backdropPath}` : title?.posterPath ? `https://image.tmdb.org/t/p/w780${title.posterPath}` : "";
  const viewers = payload?.viewers ?? [];

  return (
    <section className="admin-title-analytics">
      <div className="admin-title-analytics-back-row">
        <Button variant="outline" onClick={onBack}><ChevronLeft /> Content</Button>
      </div>
      <article className="admin-title-analytics-hero" style={backdrop ? { backgroundImage: `linear-gradient(90deg, rgba(8,8,9,.96), rgba(8,8,9,.68) 58%, rgba(8,8,9,.26)), url("${backdrop}")` } : undefined}>
        <div>
          <p className="section-kicker">{selectedTitle.mediaType === "tv" ? "Series analytics" : "Movie analytics"}</p>
          <h2>{title?.name || selectedTitle.title}</h2>
          <p>{title?.description || "Loading title description…"}</p>
          <span>{selectedTitle.mediaType === "tv" ? `${title?.seasons ?? "—"} seasons` : title?.runtime ? `${title.runtime} min` : "Movie"}</span>
        </div>
      </article>

      {error && <div className="admin-console-error">{error}</div>}
      {loading ? (
        <div className="admin-console-stat-grid" aria-label="Loading title analytics">
          {Array.from({ length: 4 }, (_, index) => <div className="admin-console-stat admin-title-stat-skeleton" key={index}><Skeleton className="h-4 w-24" /><Skeleton className="mt-4 h-8 w-28" /><Skeleton className="mt-3 h-3 w-32" /></div>)}
        </div>
      ) : (
        <div className="admin-console-stat-grid">
          <StatCard label="Total screen time" value={formatPlaybackTime(stats?.totalProgressSeconds || 0)} detail="sum of latest saved playback positions" icon={Clock3} />
          <StatCard label="Unique viewers" value={formatNumber(stats?.uniqueViewers)} detail="registered and guest viewers" icon={Users} />
          <StatCard label="Title opens" value={formatNumber(stats?.clicks)} detail="tracked title clicks" icon={Eye} />
          <StatCard label="Playback records" value={formatNumber(stats?.savedPlaybackRows)} detail={`${formatNumber(stats?.registeredViewers)} registered · ${formatNumber(stats?.guestViewers)} guest viewers`} icon={Activity} />
        </div>
      )}

      <section className="admin-console-grid">
        <Panel title="Viewer activity" kicker="Audience" icon={Users} className="is-wide">
          {loading ? <div className="admin-title-viewer-skeleton"><Skeleton /><Skeleton /><Skeleton /></div> : viewers.length ? (
            <div className="admin-title-viewer-table-wrap">
              <table className="admin-console-table">
                <thead><tr><th>Viewer</th><th>Title opens</th><th>Saved progress</th><th>Last seen</th></tr></thead>
              <tbody>{viewers.map((viewer) => <tr key={viewer.id}><td><strong>{viewer.label}</strong></td><td>{formatNumber(viewer.clicks)}</td><td>{formatPlaybackTime(viewer.progress_seconds)}</td><td>{viewer.last_seen || "—"}</td></tr>)}</tbody>
              </table>
            </div>
          ) : <div className="admin-console-empty-list">No viewer activity has been recorded for this title yet.</div>}
          <p className="admin-title-analytics-note">Screen time is estimated from each viewer’s latest saved playback position; it is not a cumulative watch-time measure.</p>
        </Panel>
      </section>
    </section>
  );
}

function AdminProfilePage({ admin, data }: { admin: AdminUser; data: AnalyticsData | null }) {
  const displayName = admin.name || admin.username || admin.email || "JokaFlix Admin";
  const username = admin.username || "Not set";
  const email = admin.email || "No email";
  const initial = displayName.trim().charAt(0).toUpperCase() || "J";
  const hasWeeklyTrend = hasValues(data?.weeklyTrend, ["clicks", "users"]);
  const hasMediaSplit = hasValues(data?.mediaSplit, ["value"]);
  const hasActiveUsers = hasValues(data?.activeUsers, ["users"]);
  const hasBestCategories = Boolean(data?.bestCategories?.length);

  return (
    <div className="admin-profile-page">
      <section className="profile-hero admin-profile-hero reveal-up">
        <div className="profile-identity">
          <div className="profile-avatar admin-profile-avatar" aria-hidden="true">
            <span>{initial}</span>
          </div>
          <div>
            <p className="section-kicker">Admin Profile</p>
            <h1>{displayName}</h1>
            <p>{email}</p>
          </div>
        </div>

        <div className="profile-side-actions">
          <div className="admin-profile-badges">
            <span><BadgeCheck />{admin.role}</span>
            <span><User />@{username}</span>
            <span><CheckCircle2 />{formatNumber(data?.summary.onlineNow)} online</span>
          </div>
        </div>
      </section>

      <section className="profile-section admin-profile-section">
        <div className="profile-section-title">
          <Activity />
          <h2>Activity Charts</h2>
        </div>
        <div className="admin-profile-chart-grid">
          <AdminProfileChartCard title="Clicks And Users" kicker={data?.period.label || "Selected period"} icon={LineChartIcon} wide>
            <ChartBox tall>
              {hasWeeklyTrend ? (
                <ChartContainer config={dashboardChartConfig} className="admin-shadcn-chart">
                  <ComposedChart data={data?.weeklyTrend ?? []}>
                    <CartesianGrid stroke="rgba(255,255,255,0.08)" vertical={false} />
                    <XAxis dataKey="day" stroke="rgba(255,255,255,0.58)" tickLine={false} axisLine={false} />
                    <YAxis stroke="rgba(255,255,255,0.58)" tickLine={false} axisLine={false} allowDecimals={false} tickFormatter={formatChartValue} width={42} />
                    <ChartTooltip content={<ChartTooltipContent formatter={formatChartTooltip} />} contentStyle={tooltipStyle} />
                    <ChartLegend />
                    <Area type="monotone" dataKey="clicks" fill="var(--color-clicks)" fillOpacity={0.18} stroke="var(--color-clicks)" strokeWidth={3} />
                    <Bar dataKey="users" fill="var(--color-users)" radius={[8, 8, 0, 0]} />
                  </ComposedChart>
                </ChartContainer>
              ) : (
                <EmptyChart label="Clicks and user activity will appear after people interact with titles." />
              )}
            </ChartBox>
          </AdminProfileChartCard>

          <AdminProfileChartCard title="Media Split" kicker="Movie versus series demand" icon={PieChartIcon}>
            <ChartBox>
              {hasMediaSplit ? (
                <ChartContainer config={dashboardChartConfig} className="admin-shadcn-chart">
                  <PieChart>
                    <Pie data={data?.mediaSplit ?? []} dataKey="value" nameKey="name" innerRadius={58} outerRadius={92} paddingAngle={5}>
                      {(data?.mediaSplit ?? []).map((entry, index) => (
                        <Cell key={entry.name} fill={chartColors[index % chartColors.length]} />
                      ))}
                    </Pie>
                    <ChartTooltip content={<ChartTooltipContent formatter={formatChartTooltip} />} contentStyle={tooltipStyle} />
                    <ChartLegend />
                  </PieChart>
                </ChartContainer>
              ) : (
                <EmptyChart label="Media split appears when movies or series are opened." />
              )}
            </ChartBox>
          </AdminProfileChartCard>

          <AdminProfileChartCard title="Category Winners" kicker="Highest intent shelves" icon={Tags}>
            {hasBestCategories ? (
              <CategoryBars items={data?.bestCategories ?? []} />
            ) : (
              <EmptyChart label="Top categories will appear after tracked title clicks." />
            )}
          </AdminProfileChartCard>
        </div>
      </section>

      <section className="profile-section admin-profile-section">
        <div className="profile-section-title">
          <Users />
          <h2>Audience Charts</h2>
        </div>
        <div className="admin-profile-chart-grid">
          <AdminProfileChartCard title="Active Users" kicker="Daily unique visitors" icon={Users} wide>
            <ChartBox>
              {hasActiveUsers ? (
                <ChartContainer config={dashboardChartConfig} className="admin-shadcn-chart">
                  <LineChart data={data?.activeUsers ?? []}>
                    <CartesianGrid stroke="rgba(255,255,255,0.08)" vertical={false} />
                    <XAxis dataKey="day" stroke="rgba(255,255,255,0.58)" tickLine={false} axisLine={false} />
                    <YAxis stroke="rgba(255,255,255,0.58)" tickLine={false} axisLine={false} allowDecimals={false} tickFormatter={formatChartValue} width={42} />
                    <ChartTooltip content={<ChartTooltipContent formatter={formatChartTooltip} />} contentStyle={tooltipStyle} />
                    <Line type="monotone" dataKey="users" stroke="#22c55e" strokeWidth={3} dot={{ r: 4 }} activeDot={{ r: 6 }} />
                  </LineChart>
                </ChartContainer>
              ) : (
                <EmptyChart label="Active user charts will appear after traffic is recorded." />
              )}
            </ChartBox>
          </AdminProfileChartCard>

          <AdminProfileChartCard title="Admin Access" kicker="Current operating scope" icon={Gauge}>
            <div className="admin-console-signal-list">
              <div><span />Analytics access</div>
              <div><span />Reports access</div>
              <div><span />User operations</div>
              <div><span />Audit visibility</div>
              <div><span />Admin ID: {admin.id.slice(0, 8)}</div>
            </div>
          </AdminProfileChartCard>

          <AdminProfileChartCard title="Live Snapshot" kicker="Session-backed presence" icon={CheckCircle2}>
            <div className="admin-console-signal-list">
              <div><span />Online now: {formatNumber(data?.summary.onlineNow)}</div>
              <div><span />Total users: {formatNumber(data?.summary.totalUsers)}</div>
              <div><span />Active today: {formatNumber(data?.summary.activeToday)}</div>
              <div><span />Registered today: {formatNumber(data?.summary.registeredToday)}</div>
            </div>
          </AdminProfileChartCard>
        </div>
      </section>
    </div>
  );
}

function UserDetailView({ detail, loading, onBack }: { detail: UserDetail | null; loading: boolean; onBack: () => void }) {
  const hasActivity = hasValues(detail?.activityTrend, ["clicks", "active_hours"]);
  const hasMediaMix = hasValues(detail?.mediaMix, ["value"]);

  return (
    <>
      <div className="admin-console-page-actions">
        <button type="button" onClick={onBack}>
          <ChevronLeft />
          Back to users
        </button>
      </div>
      {loading && !detail ? (
        <AdminPageSkeleton section="profile" />
      ) : detail ? (
        <>
          <DashboardStatStrip metrics={[
            { label: "30 day clicks", value: formatNumber(detail.stats.clicks_30d), detail: "all tracked opens" },
            { label: "Active hours", value: formatNumber(detail.stats.active_hours_30d), detail: "distinct hours online" },
            { label: "Category range", value: formatNumber(detail.stats.distinct_categories_30d), detail: "genres explored" },
            { label: "Presence", value: detail.stats.online ? "Online" : "Offline", detail: detail.stats.last_seen || "No activity" },
          ]} />
          <section className="admin-console-grid">
            <Panel title={detail.profile.label} kicker="User details" icon={Users} className="is-wide">
              <div className="admin-console-user-profile">
                <div>
                  <strong>{detail.profile.email}</strong>
                  <p>{detail.profile.role} · Joined {detail.profile.joined_at}</p>
                </div>
                <div>
                  {detail.stats.behaviorTags.map((tag) => (
                    <span key={tag}>{tag}</span>
                  ))}
                </div>
              </div>
            </Panel>
            <Panel title="Activity Pattern" kicker="14 days" icon={LineChartIcon} className="is-wide">
              <ChartBox>
                {hasActivity ? (
                  <ChartContainer config={dashboardChartConfig} className="admin-shadcn-chart">
                    <ComposedChart data={detail.activityTrend}>
                      <CartesianGrid stroke="rgba(255,255,255,0.08)" vertical={false} />
                      <XAxis dataKey="day" stroke="rgba(255,255,255,0.58)" tickLine={false} axisLine={false} />
                      <YAxis stroke="rgba(255,255,255,0.58)" tickLine={false} axisLine={false} allowDecimals={false} tickFormatter={formatChartValue} width={38} />
                      <ChartTooltip content={<ChartTooltipContent formatter={formatChartTooltip} />} contentStyle={tooltipStyle} />
                      <ChartLegend />
                      <Area type="monotone" dataKey="clicks" fill="var(--color-clicks)" fillOpacity={0.16} stroke="var(--color-clicks)" strokeWidth={3} />
                      <Bar dataKey="active_hours" name="active hours" fill="var(--color-users)" radius={[8, 8, 0, 0]} />
                    </ComposedChart>
                  </ChartContainer>
                ) : (
                  <EmptyChart label="This user has no tracked activity trend yet." />
                )}
              </ChartBox>
            </Panel>
            <Panel title="Personal Media Mix" kicker="Taste" icon={PieChartIcon}>
              <ChartBox>
                {hasMediaMix ? (
                  <ChartContainer config={dashboardChartConfig} className="admin-shadcn-chart">
                    <PieChart>
                      <Pie data={detail.mediaMix} dataKey="value" nameKey="name" innerRadius={58} outerRadius={104} paddingAngle={5}>
                        {detail.mediaMix.map((entry, index) => (
                          <Cell key={entry.name} fill={chartColors[index % chartColors.length]} />
                        ))}
                      </Pie>
                      <ChartTooltip content={<ChartTooltipContent formatter={formatMediaTooltip} />} contentStyle={tooltipStyle} />
                      <ChartLegend formatter={(value) => formatMediaType(String(value))} />
                    </PieChart>
                  </ChartContainer>
                ) : (
                  <EmptyChart label="Personal media mix appears after user activity." />
                )}
              </ChartBox>
            </Panel>
            <Panel title="Favorite Categories" kicker="Behavior" icon={Tags}>
              <CategoryBars items={detail.categoryMix} />
            </Panel>
            <Panel title="Favorite Titles" kicker="Most watched" icon={Heart}>
              <RankingList items={detail.topTitles.map((item) => ({ label: item.title, meta: formatMediaType(item.media_type), clicks: item.clicks }))} />
            </Panel>
            <Panel title="Recent Footprints" kicker="Audit" icon={ScrollText} className="is-wide">
              <PaginatedTable
                rows={detail.recentEvents}
                getRowKey={(event) => event.id}
                emptyLabel="This user has no recent tracked events."
                columns={[
                  { key: "time", header: "Time", render: (event) => event.happened_at },
                  { key: "event", header: "Event", render: (event) => event.event_type },
                  { key: "target", header: "Target", render: (event) => <><strong>{event.target}</strong><span>{formatMediaType(event.media_type)}</span></> },
                  { key: "category", header: "Category", render: (event) => event.category },
                ]}
                renderActions={(event) => [
                  { label: "View event details", icon: Eye, onClick: () => acknowledgeAction(`View ${event.event_type}`) },
                ]}
              />
            </Panel>
          </section>
        </>
      ) : (
        <div className="admin-console-empty">Unable to load user details.</div>
      )}
    </>
  );
}

function UsersPage({ data }: { data: AnalyticsData | null }) {
  const [tab, setTab] = React.useState<"overview" | "table">(() => readQueryOption("usersTab", "overview", ["overview", "table"]));
  const [detail, setDetail] = React.useState<UserDetail | null>(null);
  const [detailLoading, setDetailLoading] = React.useState(false);
  const setUsersTab = (nextTab: "overview" | "table") => {
    setTab(nextTab);
    updateDashboardQuery({ usersTab: nextTab === "overview" ? null : nextTab });
  };

  const viewUser = async (user: UserDirectoryItem) => {
    setUsersTab("table");
    setDetailLoading(true);
    setDetail(null);
    try {
      const response = await fetch(`/api/admin/users/${encodeURIComponent(user.id)}`, { credentials: "include", cache: "no-store" });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload?.error || "Unable to load user details");
      setDetail(payload as UserDetail);
    } catch (error) {
      acknowledgeAction(error instanceof Error ? error.message : "Unable to load user details");
    } finally {
      setDetailLoading(false);
    }
  };

  if (detail || detailLoading) {
    return <UserDetailView detail={detail} loading={detailLoading} onBack={() => setDetail(null)} />;
  }

  return (
    <>
      <div className="admin-console-tabs movies-tabs is-page-tabs" role="tablist" aria-label="User page views">
        <button type="button" role="tab" aria-selected={tab === "overview"} className={tab === "overview" ? "movies-tab is-active" : "movies-tab"} onClick={() => setUsersTab("overview")}>
          <BarChart3 />
          Overview
        </button>
        <button type="button" role="tab" aria-selected={tab === "table"} className={tab === "table" ? "movies-tab is-active" : "movies-tab"} onClick={() => setUsersTab("table")}>
          <Users />
          Users
        </button>
      </div>

      {tab === "overview" ? (
        <>
          <DashboardStatStrip metrics={dashboardMetrics("users", data)} />
          <section className="admin-console-grid">
            <Panel title="Active Users" kicker="7 days" icon={Users} className="is-wide">
              <ChartBox>
                {hasValues(data?.activeUsers, ["users"]) ? (
                  <ChartContainer config={dashboardChartConfig} className="admin-shadcn-chart">
                    <BarChart data={data?.activeUsers ?? []} barCategoryGap="5%" barGap={1}>
                      <CartesianGrid stroke="rgba(255,255,255,0.08)" vertical={false} />
                      <XAxis dataKey="day" stroke="rgba(255,255,255,0.58)" tickLine={false} axisLine={false} />
                      <YAxis stroke="rgba(255,255,255,0.58)" tickLine={false} axisLine={false} allowDecimals={false} tickFormatter={formatChartValue} width={36} />
                      <ChartTooltip content={<ChartTooltipContent formatter={formatChartTooltip} />} contentStyle={tooltipStyle} />
                      <Bar dataKey="users" fill="var(--color-users)" radius={[8, 8, 0, 0]} />
                    </BarChart>
                  </ChartContainer>
                ) : (
                  <EmptyChart label="User uptime appears after daily activity is tracked." />
                )}
              </ChartBox>
            </Panel>
            <Panel title="New Users" kicker="30 days" icon={CalendarDays} className="is-wide">
              <ChartBox>
                {hasValues(data?.newUsersTrend, ["users"]) ? (
                  <ChartContainer config={dashboardChartConfig} className="admin-shadcn-chart">
                    <AreaChart data={data?.newUsersTrend ?? []}>
                      <defs><linearGradient id="adminUsersPageFill" x1="0" x2="0" y1="0" y2="1"><stop offset="5%" stopColor="var(--color-users)" stopOpacity={0.58} /><stop offset="95%" stopColor="var(--color-users)" stopOpacity={0.04} /></linearGradient></defs>
                      <CartesianGrid stroke="rgba(255,255,255,0.08)" vertical={false} />
                      <XAxis dataKey="day" stroke="rgba(255,255,255,0.58)" tickLine={false} axisLine={false} minTickGap={18} />
                      <YAxis stroke="rgba(255,255,255,0.58)" tickLine={false} axisLine={false} allowDecimals={false} tickFormatter={formatChartValue} width={36} />
                      <ChartTooltip content={<ChartTooltipContent formatter={formatChartTooltip} />} contentStyle={tooltipStyle} />
                      <Area type="monotone" dataKey="users" name="new users" stroke="var(--color-users)" strokeWidth={3} fill="url(#adminUsersPageFill)" />
                    </AreaChart>
                  </ChartContainer>
                ) : <EmptyChart label="New user trend appears as users create accounts." />}
              </ChartBox>
            </Panel>
            <Panel title="User Leaderboard" kicker="Engagement" icon={Crown} className="is-wide">
              <RankingList items={(data?.leaderboard ?? []).map((item) => ({ label: item.label, meta: "tracked clicks", clicks: item.clicks }))} />
              <PreviewFooter remaining={moreCount(data?.leaderboard)} href={fullListHref("users", data?.period.duration)} />
            </Panel>
          </section>
        </>
      ) : (
        <>
        <DashboardStatStrip metrics={dashboardMetrics("users", data)} />
        <section className="admin-console-grid">
          <Panel title="Users Table" kicker="Online presence" icon={Users} className="is-wide">
            <PaginatedTable
              rows={data?.userDirectory ?? []}
              getRowKey={(user) => user.id}
              emptyLabel="No users found."
              columns={[
                { key: "user", header: "User", render: (user) => <><strong>{user.label}</strong><span>{user.email}</span></> },
                { key: "role", header: "Role", render: (user) => user.role },
                { key: "status", header: "Status", render: (user) => <><i className={`admin-console-status ${user.online ? "is-online" : ""}`} />{user.online ? "Online" : "Offline"}</> },
                { key: "joined", header: "Joined", render: (user) => user.joined_at },
                { key: "lastSeen", header: "Last seen", render: (user) => user.last_seen || "No activity" },
                { key: "clicks", header: "30d clicks", render: (user) => formatNumber(user.clicks_30d) },
                { key: "favorite", header: "Favorite", render: (user) => <><strong>{user.favorite_title}</strong><span>{user.favorite_category}</span></> },
              ]}
              renderActions={(user) => [
                { label: "View details", icon: Eye, onClick: () => void viewUser(user) },
                { label: "Suspend user", icon: Ban, onClick: () => acknowledgeAction(`Suspend ${user.label}`) },
                { label: "Activate user", icon: CheckCircle2, onClick: () => acknowledgeAction(`Activate ${user.label}`) },
              ]}
            />
          </Panel>
        </section>
        </>
      )}
    </>
  );
}

function LeaderboardsPage({ data, onSelectTitle }: { data: AnalyticsData | null; onSelectTitle: (item: TitleRank, mediaType: "movie" | "tv") => void }) {
  const [tab, setTab] = React.useState<LeaderboardTab>(() => readQueryOption("leaderboardTab", "movies", ["movies", "series", "genres", "users"]));
  const setLeaderboardTab = (nextTab: LeaderboardTab) => {
    setTab(nextTab);
    updateDashboardQuery({ leaderboardTab: nextTab === "movies" ? null : nextTab });
  };
  const rankingItems = React.useMemo(() => {
    if (tab === "movies") return (data?.topMovies ?? []).map((item) => ({ label: item.title, meta: "most opened movie", clicks: item.clicks, total_count: item.total_count }));
    if (tab === "series") return (data?.topSeries ?? []).map((item) => ({ label: item.title, meta: "most opened series", clicks: item.clicks, total_count: item.total_count }));
    if (tab === "genres") return (data?.bestCategories ?? []).map((item) => ({ label: item.category, meta: "best category/source", clicks: item.clicks, total_count: item.total_count }));
    return (data?.leaderboard ?? []).map((item) => ({ label: item.label, meta: "most active viewer", clicks: item.clicks, total_count: item.total_count }));
  }, [data, tab]);
  const topRankingItems = rankingItems.slice(0, 5);

  return (
    <section className="admin-console-grid">
      <Panel title="Leaderboards" kicker="Most loved" icon={ListOrdered} className="is-wide" action={<Link className="admin-console-view-all" href={fullListHref(tab, data?.period.duration)}>View all <ChevronRight aria-hidden="true" /></Link>}>
        <div className="admin-console-leaderboard-toolbar">
          <div className="admin-console-tabs movies-tabs" role="tablist" aria-label="Leaderboard categories">
            {leaderboardTabs.map(({ id, label, icon: Icon }) => (
              <button key={id} type="button" role="tab" aria-selected={tab === id} className={tab === id ? "movies-tab is-active" : "movies-tab"} onClick={() => setLeaderboardTab(id)}>
                <Icon />
                <span>{label}</span>
              </button>
            ))}
          </div>
        </div>
        <div className="admin-console-leaderboard-layout">
          <div className="admin-console-leaderboard-ranking">
            {tab === "movies" && <RankedTitleCards items={data?.topMovies ?? []} mediaType="movie" onSelect={onSelectTitle} />}
            {tab === "series" && <RankedTitleCards items={data?.topSeries ?? []} mediaType="tv" onSelect={onSelectTitle} />}
            {tab !== "movies" && tab !== "series" && <RankingList items={topRankingItems} />}
          </div>
          <div
            className="admin-console-leaderboard-chart"
            style={{ minHeight: Math.max(330, topRankingItems.length * 76 - 12) }}
          >
            {topRankingItems.some((item) => item.clicks > 0) ? (
              <ChartContainer config={dashboardChartConfig} className="admin-shadcn-chart">
                <BarChart data={topRankingItems} layout="vertical" barCategoryGap="5%" barGap={1} margin={{ left: 0, right: 18, top: 0, bottom: 0 }}>
                  <CartesianGrid stroke="rgba(255,255,255,0.08)" horizontal={false} />
                  <XAxis type="number" stroke="rgba(255,255,255,0.58)" tickLine={false} axisLine={false} allowDecimals={false} tickFormatter={formatChartValue} />
                  <YAxis type="category" dataKey="label" tick={false} tickLine={false} axisLine={false} width={0} />
                  <ChartTooltip content={<ChartTooltipContent formatter={formatChartTooltip} />} contentStyle={tooltipStyle} />
                  <Bar dataKey="clicks" fill="var(--color-clicks)" radius={[0, 8, 8, 0]} />
                </BarChart>
              </ChartContainer>
            ) : (
              <EmptyChart label="Leaderboard charts appear after activity is tracked." />
            )}
          </div>
        </div>
      </Panel>
    </section>
  );
}

function AuditLogsPage({ data }: { data: AnalyticsData | null }) {
  const [yearActivity, setYearActivity] = React.useState<{ day: string; actions: number }[]>([]);
  React.useEffect(() => { void fetch("/api/admin/audit-activity", { credentials: "include", cache: "no-store" }).then((response) => response.json()).then((payload) => setYearActivity(payload.activity || [])).catch(() => setYearActivity([])); }, []);
  const calendar = React.useMemo(() => {
    const counts = new Map(yearActivity.map((point) => [point.day, point.actions]));
    const max = Math.max(...yearActivity.map((point) => point.actions), 1);
    const end = new Date(); end.setHours(12, 0, 0, 0);
    const start = new Date(end); start.setDate(end.getDate() - 364 - end.getDay());
    const days = Array.from({ length: 371 }, (_, index) => {
      const date = new Date(start); date.setDate(start.getDate() + index);
      const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
      return { key, date, value: counts.get(key) || 0 };
    });
    const months: { label: string; column: number }[] = [];
    days.forEach((day, index) => { if (day.date.getDate() === 1) months.push({ label: day.date.toLocaleString(undefined, { month: "short" }), column: Math.floor(index / 7) + 1 }); });
    return { days, months, max };
  }, [yearActivity]);

  return (
    <section className="admin-console-grid">
      <Panel title="Platform activity" kicker="Last year" icon={ScrollText} className="is-wide">
        <div className="admin-audit-year-wrap" aria-label="Audit activity over the last year">
          <div className="admin-audit-months" aria-hidden="true">{calendar.months.map((month, index) => <span key={`${month.label}-${index}`} style={{ gridColumn: month.column }}>{month.label}</span>)}</div>
          <div className="admin-audit-calendar" role="grid">
            <div className="admin-audit-weekdays" aria-hidden="true"><span>Mon</span><span /><span>Wed</span><span /><span>Fri</span><span /><span /></div>
            <div className="admin-audit-days">{calendar.days.map(({ key, date, value }) => <span role="gridcell" key={key} title={`${date.toLocaleDateString()}: ${value} actions`} aria-label={`${date.toLocaleDateString()}: ${value} actions`} style={{ background: value ? `color-mix(in srgb, var(--primary) ${Math.max(18, Math.round(value / calendar.max * 100))}%, var(--app-panel))` : undefined }} />)}</div>
          </div>
          <div className="admin-audit-legend"><span>Less</span>{[0, 1, 2, 3, 4].map((level) => <i key={level} data-level={level} />)}<span>More</span><small>{yearActivity.reduce((sum, item) => sum + item.actions, 0).toLocaleString()} actions in the last year</small></div>
        </div>
      </Panel>

      <Panel title="Audit Logs" kicker="Governance" icon={ListOrdered} className="is-wide">
        <PaginatedTable
          rows={data?.auditLogs ?? []}
          getRowKey={(log) => log.id}
          emptyLabel="No audit activity tracked yet."
          columns={[
            { key: "time", header: "Time", render: (log) => log.happened_at },
            { key: "actor", header: "Actor", render: (log) => log.actor },
            { key: "event", header: "Event", render: (log) => log.event_type },
            { key: "target", header: "Target", render: (log) => <><strong>{log.target}</strong><span>{formatMediaType(log.media_type)}</span></> },
            { key: "category", header: "Category", render: (log) => log.category },
            { key: "path", header: "Path", render: (log) => log.pathname },
          ]}
          renderActions={(log) => [
            { label: "View details", icon: Eye, onClick: () => acknowledgeAction(`View ${log.event_type}`) },
            { label: "Export audit row", icon: Download, onClick: () => downloadReport("audit", "csv") },
          ]}
        />
      </Panel>
    </section>
  );
}

function ReportPreview({ type }: { type: ReportType }) {
  const sample = reportSamples[type];

  return (
    <article className="admin-console-report-preview">
      <header>
        <span>JokaFlix</span>
        <small>Sample document</small>
      </header>
      <h3>{sample.title}</h3>
      <p>{sample.audience}</p>
      <div className="admin-console-report-preview-grid">
        <section>
          <strong>Sections</strong>
          {sample.sections.map((section) => (
            <span key={section}>{section}</span>
          ))}
        </section>
        <section>
          <strong>Highlights</strong>
          {sample.highlights.map((highlight) => (
            <span key={highlight}>{highlight}</span>
          ))}
        </section>
      </div>
      <footer>
        <b>Prepared for JokaFlix leadership</b>
        <small>PDF export includes branded header, timestamp, and selected dataset.</small>
      </footer>
    </article>
  );
}

function ReportTemplateCard({
  template,
  onUse,
  onDelete,
}: {
  template: ReportTemplateItem;
  onUse: () => void;
  onDelete: () => void;
}) {
  const sections = parseJsonArray(template.sections).slice(0, 4);
  const fields = parseJsonArray(template.fields).slice(0, 3);
  const durationLabel = durationOptions.find((option) => option.id === template.duration)?.label || template.duration;

  return (
    <article className="admin-console-template-card">
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button type="button" className="admin-console-template-card-menu-trigger" aria-label={`Open actions for ${template.name}`}>
            <MoreVertical />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent className="admin-console-template-card-menu" align="end" sideOffset={8}>
          <DropdownMenuItem className="admin-console-template-card-menu-item" onClick={onUse}>
            <Eye />
            Use
          </DropdownMenuItem>
          <DropdownMenuItem
            className="admin-console-template-card-menu-item"
            onClick={() => downloadReport(template.report_type, "pdf", { duration: template.duration, sections: parseJsonArray(template.sections), templateId: template.id })}
          >
            <FileText />
            PDF
          </DropdownMenuItem>
          <DropdownMenuItem
            className="admin-console-template-card-menu-item"
            onClick={() => downloadReport(template.report_type, "csv", { duration: template.duration, sections: parseJsonArray(template.sections), templateId: template.id })}
          >
            <Download />
            CSV
          </DropdownMenuItem>
          <DropdownMenuSeparator className="admin-console-account-separator" />
          <DropdownMenuItem className="admin-console-template-card-menu-item is-danger" onClick={onDelete}>
            <Trash2 />
            Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <div className="admin-console-template-card-body">
        <div>
          <span>{templateTypeLabel(template.report_type)}</span>
          <small>{durationLabel}</small>
        </div>
        <strong>{template.name}</strong>
        <p>{template.description}</p>
        <div className="admin-console-template-card-tags">
          {(sections.length ? sections : fields).map((item) => (
            <span key={item}>{item}</span>
          ))}
        </div>
        <footer>
          <small>Updated {template.updated_at}</small>
        </footer>
      </div>
    </article>
  );
}

function ReportsPage({ data }: { data: AnalyticsData | null }) {
  const [modalOpen, setModalOpen] = React.useState(false);
  const [selectedReport, setSelectedReport] = React.useState<ReportType>("executive");
  const [selectedFormat, setSelectedFormat] = React.useState<ReportFormat>("pdf");
  const [selectedDuration, setSelectedDuration] = React.useState<AdminDuration>(data?.period.duration || "last_30_days");
  const [selectedSections, setSelectedSections] = React.useState<string[]>(["summary", "audience", "content", "activity"]);
  const [selectedTemplateId, setSelectedTemplateId] = React.useState("");
  const [templateName, setTemplateName] = React.useState("JokaFlix Investor Operating Report");
  const [templateDescription, setTemplateDescription] = React.useState("Premium investor-ready report with branded cover, KPI scorecards, charts, recommendations, and appendix tables.");
  const [templatePrompt, setTemplatePrompt] = React.useState("Create a beautiful board-level report document with a premium cover, executive narrative, KPI cards, visual chart sections, management recommendations, and polished export rules.");
  const [templateFields, setTemplateFields] = React.useState("active users, clicks today, top movies, best categories, user growth, content demand, management recommendations");
  const [localTemplates, setLocalTemplates] = React.useState<ReportTemplateItem[]>([]);
  const [deletedTemplateIds, setDeletedTemplateIds] = React.useState<Set<string>>(() => new Set());
  const [confirmTemplate, setConfirmTemplate] = React.useState<ReportTemplateItem | null>(null);
  const [visibleConfirmTemplate, setVisibleConfirmTemplate] = React.useState<ReportTemplateItem | null>(null);
  const [savingTemplate, setSavingTemplate] = React.useState(false);
  const [tab, setTab] = React.useState<"overview" | "table">(() => readQueryOption("reportsTab", "overview", ["overview", "table"]));
  const reportModalPresent = useAnimatedPresence(modalOpen);
  const confirmTemplatePresent = useAnimatedPresence(Boolean(confirmTemplate));
  const setReportsTab = (nextTab: "overview" | "table") => {
    setTab(nextTab);
    updateDashboardQuery({ reportsTab: nextTab === "overview" ? null : nextTab });
  };
  const selectedOption = reportOptions.find((report) => report.id === selectedReport) ?? reportOptions[0];
  const reportHistory = data?.reportHistory ?? [];
  const reportTemplates = React.useMemo(() => {
    const merged = [...localTemplates, ...(data?.reportTemplates ?? [])].filter((template) => !deletedTemplateIds.has(template.id));
    const seen = new Set<string>();
    return merged.filter((template) => {
      if (seen.has(template.id)) return false;
      seen.add(template.id);
      return true;
    });
  }, [data?.reportTemplates, deletedTemplateIds, localTemplates]);
  const selectedTemplate = reportTemplates.find((template) => template.id === selectedTemplateId);
  const pdfCount = reportHistory.filter((report) => report.format === "pdf").length;
  const csvCount = reportHistory.filter((report) => report.format === "csv").length;

  React.useEffect(() => {
    if (data?.period.duration) setSelectedDuration(data.period.duration);
  }, [data?.period.duration]);

  React.useEffect(() => {
    if (confirmTemplate) setVisibleConfirmTemplate(confirmTemplate);
  }, [confirmTemplate]);

  React.useEffect(() => {
    if (!confirmTemplatePresent) setVisibleConfirmTemplate(null);
  }, [confirmTemplatePresent]);

  const createReport = () => {
    downloadReport(selectedTemplate ? selectedTemplate.report_type : selectedReport, selectedFormat, {
      duration: selectedTemplate ? selectedTemplate.duration : selectedDuration,
      sections: selectedTemplate ? parseJsonArray(selectedTemplate.sections, selectedSections) : selectedSections,
      templateId: selectedTemplate?.id || null,
    });
    setModalOpen(false);
  };

  const applyTemplate = (template: ReportTemplateItem) => {
    setSelectedTemplateId(template.id);
    setSelectedReport(template.report_type);
    setSelectedDuration(template.duration);
    setSelectedSections(parseJsonArray(template.sections, selectedSections));
    setSelectedFormat("pdf");
    setModalOpen(true);
  };

  const toggleSection = (section: string) => {
    setSelectedSections((current) => (
      current.includes(section)
        ? current.filter((item) => item !== section)
        : [...current, section]
    ));
  };

  const saveTemplate = async () => {
    if (savingTemplate) return;
    setSavingTemplate(true);
    try {
      const response = await fetch("/api/admin/report-templates", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: templateName,
          description: templateDescription,
          reportType: selectedReport,
          duration: selectedDuration,
          sections: selectedSections,
          fields: templateFields.split(",").map((field) => field.trim()).filter(Boolean),
          prompt: templatePrompt,
        }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload?.error || "Unable to save template");
      const saved = payload.template as ReportTemplateItem;
      setLocalTemplates((current) => [saved, ...current]);
      setSelectedTemplateId(saved.id);
      setModalOpen(false);
    } catch (error) {
      acknowledgeAction(error instanceof Error ? error.message : "Unable to save template");
    } finally {
      setSavingTemplate(false);
    }
  };

  const deleteTemplate = async (template: ReportTemplateItem) => {
    try {
      const response = await fetch(`/api/admin/report-templates?id=${encodeURIComponent(template.id)}`, {
        method: "DELETE",
        credentials: "include",
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload?.error || "Unable to delete template");
      setDeletedTemplateIds((current) => new Set(current).add(template.id));
      setLocalTemplates((current) => current.filter((item) => item.id !== template.id));
      if (selectedTemplateId === template.id) setSelectedTemplateId("");
      setConfirmTemplate(null);
    } catch (error) {
      acknowledgeAction(error instanceof Error ? error.message : "Unable to delete template");
    }
  };

  return (
    <>
      <div className="admin-console-tabs movies-tabs is-page-tabs" role="tablist" aria-label="Report page views">
        <button type="button" role="tab" aria-selected={tab === "overview"} className={tab === "overview" ? "movies-tab is-active" : "movies-tab"} onClick={() => setReportsTab("overview")}>
          <BarChart3 />
          Overview
        </button>
        <button type="button" role="tab" aria-selected={tab === "table"} className={tab === "table" ? "movies-tab is-active" : "movies-tab"} onClick={() => setReportsTab("table")}>
          <FileText />
          Table
        </button>
      </div>

      {tab === "overview" ? (
        <>
          <section className="admin-console-grid">
            <Panel title="Generated reports" kicker="Report history" icon={FileText} className="is-wide" action={<Button className="admin-refresh-button" onClick={() => { setSelectedTemplateId(""); setModalOpen(true); }}><Plus /> New Report</Button>}>
              <PaginatedTable rows={reportHistory} getRowKey={(report) => report.id} emptyLabel="No reports have been generated yet." columns={[{ key: "title", header: "Report", render: (report) => <><strong>{report.title}</strong><span>{report.report_type}</span></> }, { key: "format", header: "Format", render: (report) => report.format.toUpperCase() }, { key: "rows", header: "Records", render: (report) => formatNumber(report.row_count) }, { key: "status", header: "Status", render: () => "Ready" }, { key: "generatedBy", header: "Generated by", render: (report) => report.generated_by }, { key: "timestamp", header: "Date", render: (report) => report.generated_at }]} renderActions={(report) => [{ label: "Download PDF", icon: FileText, onClick: () => downloadReport(report.report_type as ReportType, "pdf", { duration: report.duration, sections: parseJsonArray(report.sections) }) }, { label: "Download CSV", icon: Download, onClick: () => downloadReport(report.report_type as ReportType, "csv", { duration: report.duration, sections: parseJsonArray(report.sections) }) }]} />
            </Panel>
            <Panel title="Saved templates" kicker="Reusable documents" icon={BrainCircuit} className="is-wide">
              <div className="admin-console-template-library-head">
                <div>
                  <strong>Reusable report templates</strong>
                  <p>Start future exports from a saved report layout.</p>
                </div>
              </div>
              {reportTemplates.length ? (
                <div className="admin-console-template-grid">
                  {reportTemplates.map((template) => (
                    <ReportTemplateCard key={template.id} template={template} onUse={() => applyTemplate(template)} onDelete={() => setConfirmTemplate(template)} />
                  ))}
                </div>
              ) : (
                <div className="admin-console-empty-template-library">
                  <FileText />
                  <strong>No AI templates yet</strong>
                  <p>Create a reusable report template and it will appear here as a visual document card.</p>
                  <button type="button" className="admin-console-new-report" onClick={() => setModalOpen(true)}>
                    <Plus />
                    New Report
                  </button>
                </div>
              )}
            </Panel>
          </section>
        </>
      ) : (
        <section className="admin-console-grid">
          <Panel title="Generated Reports" kicker="History" icon={FileText} className="is-wide">
            <PaginatedTable
              rows={reportHistory}
              getRowKey={(report) => report.id}
              emptyLabel="No reports have been generated yet."
              columns={[
                { key: "title", header: "Report", render: (report) => <><strong>{report.title}</strong><span>{report.report_type}</span></> },
                { key: "format", header: "Format", render: (report) => report.format.toUpperCase() },
                { key: "rows", header: "Rows", render: (report) => formatNumber(report.row_count) },
                { key: "duration", header: "Duration", render: (report) => durationOptions.find((option) => option.id === report.duration)?.label || report.duration },
                { key: "generatedBy", header: "Generated by", render: (report) => report.generated_by },
                { key: "timestamp", header: "Timestamp", render: (report) => report.generated_at },
              ]}
              renderActions={(report) => [
                { label: "View details", icon: Eye, onClick: () => acknowledgeAction(`View ${report.title}`) },
                { label: "Download PDF", icon: FileText, onClick: () => downloadReport(report.report_type as ReportType, "pdf", { duration: report.duration, sections: parseJsonArray(report.sections) }) },
                { label: "Download CSV", icon: Download, onClick: () => downloadReport(report.report_type as ReportType, "csv", { duration: report.duration, sections: parseJsonArray(report.sections) }) },
              ]}
            />
          </Panel>
        </section>
      )}

      {reportModalPresent && (
        <div className={`admin-console-modal-layer ${modalOpen ? "is-open" : "is-closing"}`} role="presentation">
          <button type="button" className="admin-console-modal-backdrop" onClick={() => setModalOpen(false)} aria-label="Close report creator" />
          <section className="admin-console-modal" role="dialog" aria-modal="true" aria-labelledby="admin-report-modal-title">
            <header>
              <div>
                <p className="section-kicker">Create</p>
                <h2 id="admin-report-modal-title">New Report</h2>
              </div>
              <button type="button" onClick={() => setModalOpen(false)} aria-label="Close report creator">
                <X />
              </button>
            </header>
            <div className="admin-console-modal-grid">
              <div className="admin-console-report-form">
                <AdminDropdown
                  label="Reuse template"
                  value={selectedTemplateId}
                  options={[
                    { id: "", label: "Start from scratch" },
                    ...reportTemplates.map((template) => ({ id: template.id, label: template.name })),
                  ]}
                  onChange={setSelectedTemplateId}
                />
                <AdminDropdown
                  label="Report type"
                  value={selectedTemplate?.report_type || selectedReport}
                  options={reportTypeDropdownOptions}
                  onChange={setSelectedReport}
                  disabled={Boolean(selectedTemplate)}
                />
                <AdminDropdown
                  label="Duration"
                  value={selectedTemplate?.duration || selectedDuration}
                  options={durationOptions}
                  onChange={setSelectedDuration}
                  disabled={Boolean(selectedTemplate)}
                />
                <AdminDropdown label="Export format" value={selectedFormat} options={reportFormatOptions} onChange={setSelectedFormat} />
                <div className="admin-console-report-selection">
                  <strong>{selectedTemplate?.name || selectedOption.label}</strong>
                  <p>{selectedTemplate?.description || selectedOption.description}</p>
                </div>
                {!selectedTemplate && (
                  <>
                    <div className="admin-console-report-checks">
                      <span>Report sections</span>
                      {reportSectionOptions.map((section) => (
                        <label key={section.id}>
                          <input type="checkbox" checked={selectedSections.includes(section.id)} onChange={() => toggleSection(section.id)} />
                          {section.label}
                        </label>
                      ))}
                    </div>
                    <label>
                      <span>Template name</span>
                      <input value={templateName} onChange={(event) => setTemplateName(event.target.value)} />
                    </label>
                    <label>
                      <span>Description</span>
                      <textarea value={templateDescription} onChange={(event) => setTemplateDescription(event.target.value)} />
                    </label>
                    <label>
                      <span>Fields to emphasize</span>
                      <input value={templateFields} onChange={(event) => setTemplateFields(event.target.value)} />
                    </label>
                    <label>
                      <span>AI template instruction</span>
                      <textarea value={templatePrompt} onChange={(event) => setTemplatePrompt(event.target.value)} />
                    </label>
                    <button type="button" className="admin-console-template-save" onClick={() => void saveTemplate()} disabled={savingTemplate || !selectedSections.length}>
                      <FileText />
                      {savingTemplate ? <><DashRing className="button-dash-ring" /> Creating template…</> : "Create reusable AI template"}
                    </button>
                  </>
                )}
                <button type="button" className="admin-console-create-report" onClick={createReport}>
                  {selectedFormat === "pdf" ? <FileText /> : <Download />}
                  Create report
                </button>
              </div>
              {selectedTemplate ? (
                <article className="admin-console-report-preview">
                  <header>
                    <span>JokaFlix</span>
                    <small>Saved template</small>
                  </header>
                  <h3>{selectedTemplate.name}</h3>
                  <p>{selectedTemplate.description}</p>
                  <div className="admin-console-template-body">
                    {selectedTemplate.template_body.split("\n").slice(0, 18).map((line, index) => (
                      <p key={`${line}-${index}`}>{line || " "}</p>
                    ))}
                  </div>
                  <footer>
                    <b>Reusable report template</b>
                    <small>Updated {selectedTemplate.updated_at}</small>
                  </footer>
                </article>
              ) : (
                <ReportPreview type={selectedReport} />
              )}
            </div>
          </section>
        </div>
      )}

      {confirmTemplatePresent && visibleConfirmTemplate && (
        <div className={`admin-console-modal-layer ${confirmTemplate ? "is-open" : "is-closing"}`} role="presentation">
          <button type="button" className="admin-console-modal-backdrop" onClick={() => setConfirmTemplate(null)} aria-label="Cancel template deletion" />
          <section className="admin-console-confirm-modal" role="dialog" aria-modal="true" aria-labelledby="admin-template-delete-title">
            <header>
              <span>
                <Trash2 />
              </span>
              <div>
                <p className="section-kicker">Delete template</p>
                <h2 id="admin-template-delete-title">Remove this report template?</h2>
              </div>
            </header>
            <p>Deleting <strong>{visibleConfirmTemplate.name}</strong> removes it from reusable report templates. Generated report history will remain untouched.</p>
            <footer>
              <button type="button" onClick={() => setConfirmTemplate(null)}>Cancel</button>
              <button type="button" className="is-danger" onClick={() => void deleteTemplate(visibleConfirmTemplate)}>
                <Trash2 />
                Delete template
              </button>
            </footer>
          </section>
        </div>
      )}
    </>
  );
}

function FormattedMessage({ content }: { content: string }) {
  const parseInline = (value: string, keyPrefix: string): React.ReactNode[] => {
    const nodes: React.ReactNode[] = [];
    const pattern = /(<u>.*?<\/u>|\+\+.*?\+\+|\*\*.*?\*\*|__.*?__|\*[^*\n]+\*|_[^_\n]+_)/g;
    let cursor = 0;
    let match: RegExpExecArray | null;

    while ((match = pattern.exec(value)) !== null) {
      if (match.index > cursor) nodes.push(value.slice(cursor, match.index));
      const token = match[0];
      const key = `${keyPrefix}-${match.index}`;

      if (token.startsWith("**") && token.endsWith("**")) {
        nodes.push(<strong key={key}>{token.slice(2, -2)}</strong>);
      } else if (token.startsWith("__") && token.endsWith("__")) {
        nodes.push(<u key={key}>{token.slice(2, -2)}</u>);
      } else if (token.startsWith("++") && token.endsWith("++")) {
        nodes.push(<u key={key}>{token.slice(2, -2)}</u>);
      } else if (token.startsWith("<u>") && token.endsWith("</u>")) {
        nodes.push(<u key={key}>{token.slice(3, -4)}</u>);
      } else if ((token.startsWith("*") && token.endsWith("*")) || (token.startsWith("_") && token.endsWith("_"))) {
        nodes.push(<em key={key}>{token.slice(1, -1)}</em>);
      } else {
        nodes.push(token);
      }

      cursor = match.index + token.length;
    }

    if (cursor < value.length) nodes.push(value.slice(cursor));
    return nodes;
  };

  const normalizeTableRow = (line: string) =>
    line
      .trim()
      .replace(/^\|/, "")
      .replace(/\|$/, "")
      .split("|")
      .map((cell) => cell.trim());

  const blocks = content
    .split(/\n{2,}/)
    .map((block) => block.trim())
    .filter(Boolean);
  if (!blocks.length) return null;

  return (
    <>
      {blocks.map((block, index) => {
        const lines = block.split("\n").map((line) => line.trim()).filter(Boolean);
        const looksLikeTable = lines.length >= 2 && lines.every((line) => line.includes("|")) && /^:?-{3,}:?$/.test(normalizeTableRow(lines[1])[0] || "");

        if (looksLikeTable) {
          const [headLine, , ...bodyLines] = lines;
          const headers = normalizeTableRow(headLine);
          const rows = bodyLines.map(normalizeTableRow);
          return (
            <div className="admin-console-chat-table-wrap" key={`table-${index}`}>
              <table className="admin-console-chat-table">
                <thead>
                  <tr>
                    {headers.map((header, cellIndex) => (
                      <th key={`${header}-${cellIndex}`}>{parseInline(header, `th-${index}-${cellIndex}`)}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row, rowIndex) => (
                    <tr key={`row-${index}-${rowIndex}`}>
                      {headers.map((_, cellIndex) => (
                        <td key={`cell-${index}-${rowIndex}-${cellIndex}`}>
                          {parseInline(row[cellIndex] || "", `td-${index}-${rowIndex}-${cellIndex}`)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          );
        }

        if (lines.every((line) => line.startsWith("- ") || line.startsWith("* "))) {
          return (
            <ul key={`list-${index}`}>
              {lines.map((line, lineIndex) => (
                <li key={`${line}-${lineIndex}`}>{parseInline(line.slice(2), `li-${index}-${lineIndex}`)}</li>
              ))}
            </ul>
          );
        }

        return (
          <p key={`paragraph-${index}`}>
            {parseInline(lines.join(" "), `p-${index}`)}
          </p>
        );
      })}
    </>
  );
}

function TypingDots() {
  return (
    <span className="admin-console-typing" aria-label="AI Manager is typing">
      <span className="admin-console-typing-orb is-red" />
      <span className="admin-console-typing-orb is-white" />
    </span>
  );
}

function renderCampaignInline(text: string, keyPrefix: string): React.ReactNode[] {
  const tokens = text.split(/(\*\*[^*]+\*\*|\*[^*]+\*|<u>[\s\S]*?<\/u>)/g).filter(Boolean);
  return tokens.map((token, index) => {
    const key = `${keyPrefix}-${index}`;
    if (token.startsWith("**") && token.endsWith("**")) return <strong key={key}>{token.slice(2, -2)}</strong>;
    if (token.startsWith("*") && token.endsWith("*")) return <em key={key}>{token.slice(1, -1)}</em>;
    if (token.startsWith("<u>") && token.endsWith("</u>")) return <u key={key}>{token.slice(3, -4)}</u>;
    return <React.Fragment key={key}>{token}</React.Fragment>;
  });
}

function CampaignFormattedMessage({ text }: { text: string }) {
  const blocks = text.split(/\n{2,}/).map((block) => block.trim()).filter(Boolean);
  if (!blocks.length) return null;

  return (
    <div className="campaign-formatted-message">
      {blocks.map((block, blockIndex) => {
        const lines = block.split("\n").map((line) => line.trim()).filter(Boolean);
        if (lines.every((line) => line.startsWith("- "))) {
          return (
            <ul key={`campaign-list-${blockIndex}`}>
              {lines.map((line, lineIndex) => (
                <li key={`campaign-list-${blockIndex}-${lineIndex}`}>{renderCampaignInline(line.slice(2), `campaign-li-${blockIndex}-${lineIndex}`)}</li>
              ))}
            </ul>
          );
        }

        return <p key={`campaign-copy-${blockIndex}`}>{renderCampaignInline(lines.join(" "), `campaign-p-${blockIndex}`)}</p>;
      })}
    </div>
  );
}

function tmdbCampaignImage(path?: string | null, size = "w780") {
  return path ? `https://image.tmdb.org/t/p/${size}${path}` : "";
}

async function fetchCampaignCover(item: CampaignPosterItem) {
  if (item.backdrop_path || item.poster_path) return item.backdrop_path || item.poster_path || "";
  if (!item.tmdb_id) return "";

  const apiKey = process.env.NEXT_PUBLIC_TMDB_API_KEY;
  if (!apiKey) return "";

  const mediaType = item.media_type === "tv" ? "tv" : "movie";
  const response = await fetch(`https://api.themoviedb.org/3/${mediaType}/${item.tmdb_id}?api_key=${apiKey}`, { cache: "force-cache" });
  if (!response.ok) return "";
  const details = (await response.json().catch(() => null)) as { backdrop_path?: string | null; poster_path?: string | null } | null;
  return details?.backdrop_path || details?.poster_path || "";
}

export async function fetchAdminTitlePoster(title: Pick<TitleRank, "title" | "tmdb_id" | "media_type" | "poster_path" | "backdrop_path">, mediaType: "movie" | "tv") {
  return fetchCampaignCover({ ...title, clicks: 0, media_type: mediaType, type: mediaType });
}

function CampaignPage({ data }: { data: AnalyticsData | null }) {
  const [composing, setComposing] = React.useState(false);
  const [campaignHistory, setCampaignHistory] = React.useState<{ id: string; subject: string; recipient_count: number; failed_count: number; sent_at: string; sent_by: string }[]>([]);
  const [templateId, setTemplateId] = React.useState<CampaignTemplateId>("weekly");
  const [posterCriteria, setPosterCriteria] = React.useState<CampaignPosterCriteria>("trending");
  const [posterLayout, setPosterLayout] = React.useState<CampaignPosterLayout>("strip");
  const [posterCount, setPosterCount] = React.useState(5);
  const [subject, setSubject] = React.useState(campaignTemplates[0].subject);
  const [body, setBody] = React.useState(campaignTemplates[0].body);
  const [cta, setCta] = React.useState(campaignTemplates[0].cta);
  const [aiOpen, setAiOpen] = React.useState(false);
  const [aiPrompt, setAiPrompt] = React.useState("");
  const [aiResult, setAiResult] = React.useState("");
  const [aiLoading, setAiLoading] = React.useState(false);
  const [aiCopied, setAiCopied] = React.useState(false);
  const [previewOpen, setPreviewOpen] = React.useState(false);
  const [campaignSending, setCampaignSending] = React.useState(false);
  const [recipientMode, setRecipientMode] = React.useState<CampaignRecipientMode>("all");
  const [selectedUserIds, setSelectedUserIds] = React.useState<string[]>([]);
  const [posterCoverMap, setPosterCoverMap] = React.useState<Record<string, string>>({});
  const aiModalPresent = useAnimatedPresence(aiOpen);
  const previewModalPresent = useAnimatedPresence(previewOpen);

  React.useEffect(() => { void fetch("/api/admin/campaign/send", { credentials: "include", cache: "no-store" }).then((response) => response.json()).then((payload) => setCampaignHistory(payload.campaigns || [])).catch(() => undefined); }, []);

  const template = campaignTemplates.find((item) => item.id === templateId) || campaignTemplates[0];
  const posterSources = React.useMemo<CampaignPosterItem[]>(() => {
    const topMovies = (data?.topMovies || []).map((item) => ({ ...item, type: "Movie" }));
    const topSeries = (data?.topSeries || []).map((item) => ({ ...item, type: "Series" }));

    if (posterCriteria === "top_movies") return topMovies;
    if (posterCriteria === "top_series") return topSeries;
    if (posterCriteria === "personalized") return [...topMovies.slice(0, 3), ...topSeries.slice(0, 3)];
    return [...topMovies, ...topSeries].sort((a, b) => b.clicks - a.clicks);
  }, [data?.topMovies, data?.topSeries, posterCriteria]);
  const posterSourceKey = posterSources.map((item) => `${item.media_type}-${item.tmdb_id || item.title}`).join("|");
  const posterItems = posterSources.slice(0, posterCount).map((item) => {
    const key = `${item.media_type}-${item.tmdb_id || item.title}`;
    const imagePath = posterCoverMap[key] || item.backdrop_path || item.poster_path || "";
    return { ...item, imageUrl: tmdbCampaignImage(imagePath) };
  });
  const campaignHeroImage = posterItems.find((item) => item.imageUrl)?.imageUrl;
  const posterSummary = posterItems.length
    ? posterItems.map((item) => item.title).join(", ")
    : "fresh trending movies and series";
  const selectedUsers = (data?.userDirectory || []).filter((user) => selectedUserIds.includes(user.id));
  const recipientSummary = recipientMode === "all"
    ? `All members (${formatNumber(data?.summary.totalUsers || data?.userDirectory?.length || 0)})`
    : selectedUsers.length
      ? `${selectedUsers.length} selected member${selectedUsers.length === 1 ? "" : "s"}`
      : "No selected members yet";

  React.useEffect(() => {
    let cancelled = false;
    const visibleItems = posterSources.slice(0, posterCount);
    if (!visibleItems.length) return;

    void Promise.all(visibleItems.map(async (item) => {
      const key = `${item.media_type}-${item.tmdb_id || item.title}`;
      if (posterCoverMap[key]) return null;
      const cover = await fetchCampaignCover(item).catch(() => "");
      return cover ? [key, cover] as const : null;
    })).then((entries) => {
      if (cancelled) return;
      const nextEntries = entries.filter((entry): entry is readonly [string, string] => Boolean(entry));
      if (!nextEntries.length) return;
      setPosterCoverMap((current) => ({ ...current, ...Object.fromEntries(nextEntries) }));
    });

    return () => {
      cancelled = true;
    };
  }, [posterCount, posterSourceKey]);

  const applyTemplate = (nextTemplateId: CampaignTemplateId) => {
    const nextTemplate = campaignTemplates.find((item) => item.id === nextTemplateId) || campaignTemplates[0];
    setTemplateId(nextTemplate.id);
    setSubject(nextTemplate.subject);
    setBody(nextTemplate.body);
    setCta(nextTemplate.cta);
  };

  const buildAiInstruction = () => {
    const instruction = aiPrompt.trim();
    return [
      "Write a commercial JokaFlix campaign email message for subscribers.",
      `Template tone: ${template.tone}.`,
      `Current subject: ${subject}.`,
      `CTA: ${cta}.`,
      `Feature these titles: ${posterSummary}.`,
      instruction ? `Admin prompt: ${instruction}.` : "Admin prompt: make it clear, persuasive, and easy to paste into the campaign message field.",
      "You may use **bold headings**, *italic title names*, <u>underlined calls to action</u>, blank-line paragraphs, and - bullet lists.",
      "Return only the email body copy, not a subject line.",
    ].join(" ");
  };

  const composeWithAi = async () => {
    if (aiLoading) return;
    setAiLoading(true);
    setAiResult("");
    setAiCopied(false);
    try {
      const response = await fetch("/api/admin/ai", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: buildAiInstruction(), duration: data?.period.duration }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload?.error || "AI composer failed to generate content.");
      setAiResult(String(payload?.answer || "").trim());
    } catch (error) {
      setAiResult(error instanceof Error ? error.message : "AI composer failed to generate content.");
    } finally {
      setAiLoading(false);
    }
  };

  const copyAiResult = async () => {
    if (!aiResult.trim()) return;
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(aiResult);
    }
    setAiCopied(true);
    toast.success("Copied successfully");
    window.setTimeout(() => setAiCopied(false), 1600);
  };

  const sendCampaign = async () => {
    if (campaignSending) return;
    if (recipientMode === "selected" && selectedUserIds.length === 0) {
      toast.error("Select at least one member before sending");
      return;
    }

    setCampaignSending(true);
    try {
      const response = await fetch("/api/admin/campaign/send", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subject,
          body,
          cta,
          recipientMode,
          selectedUserIds,
          posters: posterItems,
        }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload?.error || "Campaign could not be sent");
      toast.success(`Campaign sent to ${formatNumber(payload?.sent)} member${Number(payload?.sent) === 1 ? "" : "s"}`);
      void fetch("/api/admin/campaign/send", { credentials: "include", cache: "no-store" }).then((response) => response.json()).then((result) => setCampaignHistory(result.campaigns || []));
      setPreviewOpen(false);
      setComposing(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Campaign could not be sent");
    } finally {
      setCampaignSending(false);
    }
  };

  if (!composing) {
    return <section className="admin-campaign-page">
      <div className="admin-console-stat-grid">
        <StatCard label="Campaigns sent" value={formatNumber(campaignHistory.length)} detail="saved campaign history" icon={Send} />
        <StatCard label="Members reached" value={formatNumber(campaignHistory.reduce((sum, campaign) => sum + Number(campaign.recipient_count || 0), 0))} detail="successful deliveries" icon={Users} />
        <StatCard label="Failed deliveries" value={formatNumber(campaignHistory.reduce((sum, campaign) => sum + Number(campaign.failed_count || 0), 0))} detail="email delivery failures" icon={Activity} />
      </div>
      <Panel title="Campaigns" kicker="Email activity" icon={Send} className="is-wide" action={<Button className="admin-refresh-button" onClick={() => setComposing(true)}><Plus /> New Campaign</Button>}>
        <PaginatedTable rows={campaignHistory} getRowKey={(row) => row.id} emptyLabel="No campaigns sent yet. Create a campaign to reach your members." columns={[{ key: "subject", header: "Campaign", render: (row) => <strong>{row.subject}</strong> }, { key: "recipients", header: "Recipients", render: (row) => formatNumber(row.recipient_count) }, { key: "failed", header: "Failed", render: (row) => formatNumber(row.failed_count) }, { key: "sentBy", header: "Sent by", render: (row) => row.sent_by }, { key: "date", header: "Date sent", render: (row) => new Date(row.sent_at).toLocaleString() }]} />
      </Panel>
    </section>;
  }

  return (
    <section className="admin-console-grid campaign-console">
      <Panel
        title="Campaign composer"
        kicker="Email campaign"
        className="is-wide"
        action={(
          <div className="campaign-heading-actions"><Button type="button" variant="outline" onClick={() => setComposing(false)}>Back to campaigns</Button><Button className="admin-refresh-button campaign-heading-action" type="button" onClick={() => setAiOpen(true)}><BrainCircuit /> Compose with AI</Button></div>
        )}
      >
        <div className="campaign-builder">
          <div className="campaign-form-grid">
            <AdminDropdown label="Template" value={templateId} options={campaignTemplates.map(({ id, label }) => ({ id, label }))} onChange={applyTemplate} />
            <AdminDropdown label="Poster criteria" value={posterCriteria} options={campaignPosterCriteriaOptions} onChange={setPosterCriteria} />
            <AdminDropdown label="Poster layout" value={posterLayout} options={campaignPosterLayouts} onChange={setPosterLayout} />
            <label className="campaign-field">
              <span>Poster count</span>
              <input type="number" min={3} max={10} value={posterCount} onChange={(event) => setPosterCount(Math.min(10, Math.max(3, Number(event.target.value) || 5)))} />
            </label>
          </div>

          <label className="campaign-field">
            <span>Subject</span>
            <input value={subject} onChange={(event) => setSubject(event.target.value)} />
          </label>

          <label className="campaign-field">
            <span>Campaign message</span>
            <textarea value={body} onChange={(event) => setBody(event.target.value)} rows={6} />
          </label>

          <div className="campaign-form-grid">
            <label className="campaign-field">
              <span>CTA label</span>
              <input value={cta} onChange={(event) => setCta(event.target.value)} />
            </label>
            <AdminDropdown
              label="Audience"
              value={recipientMode}
              options={[
                { id: "all", label: "All members" },
                { id: "selected", label: "Selected members" },
              ]}
              onChange={setRecipientMode}
            />
          </div>

          {recipientMode === "selected" && (
            <CampaignUserSelect
              users={data?.userDirectory || []}
              selectedIds={selectedUserIds}
              onChange={setSelectedUserIds}
            />
          )}
          <p className="campaign-recipient-summary">Recipients: {recipientSummary}</p>

          <div className="campaign-actions">
            <Button className="admin-refresh-button" type="button" onClick={() => setPreviewOpen(true)}>
              <Eye /> Preview
            </Button>
            <Button
              className={`admin-refresh-button ${campaignSending ? "is-loading" : ""}`}
              type="button"
              onClick={sendCampaign}
              disabled={campaignSending || (recipientMode === "selected" && selectedUserIds.length === 0)}
            >
              {campaignSending ? <DashRing className="button-dash-ring" aria-label="Sending campaign" /> : <><Send /> Send</>}
            </Button>
          </div>
        </div>
      </Panel>

      {aiModalPresent && (
        <div className={`admin-console-modal-layer ${aiOpen ? "is-open" : "is-closing"}`} role="presentation">
          <button type="button" className="admin-console-modal-backdrop" onClick={() => setAiOpen(false)} aria-label="Close AI composer" />
          <section className="admin-console-modal campaign-ai-modal" role="dialog" aria-modal="true" aria-labelledby="campaign-ai-modal-title">
            <header>
              <div>
                <p className="section-kicker">AI composer</p>
                <h2 id="campaign-ai-modal-title">Compose with AI</h2>
              </div>
              <button type="button" onClick={() => setAiOpen(false)} aria-label="Close AI composer">
                <X />
              </button>
            </header>
            <div className="campaign-modal-stack">
              <label className="campaign-field">
                <span>Prompt</span>
                <textarea
                  value={aiPrompt}
                  onChange={(event) => setAiPrompt(event.target.value)}
                  placeholder="Example: write a short urgent weekend email for people who love fantasy series."
                  rows={5}
                />
              </label>
              <Button className={`admin-refresh-button ${aiLoading ? "is-loading" : ""}`} type="button" onClick={composeWithAi} disabled={aiLoading}>
                {aiLoading ? <DashRing className="button-dash-ring" aria-label="Composing" /> : <><Send /> Generate message</>}
              </Button>
              <div className="campaign-ai-result">
                <div>
                  <span>AI result</span>
                  <button
                    type="button"
                    className="campaign-ai-copy-button"
                    onClick={copyAiResult}
                    disabled={!aiResult.trim()}
                    aria-label={aiCopied ? "Copied campaign message" : "Copy campaign message"}
                    title={aiCopied ? "Copied" : "Copy"}
                  >
                    {aiCopied ? <Check /> : <Clipboard />}
                  </button>
                </div>
                <p>{aiResult || "The generated campaign message will appear here. Copy it, close this modal, and paste it into Campaign message if you want to use it."}</p>
              </div>
            </div>
          </section>
        </div>
      )}

      {previewModalPresent && (
        <div className={`admin-console-modal-layer ${previewOpen ? "is-open" : "is-closing"}`} role="presentation">
          <button type="button" className="admin-console-modal-backdrop" onClick={() => setPreviewOpen(false)} aria-label="Close campaign preview" />
          <section className="admin-console-modal campaign-preview-modal" role="dialog" aria-modal="true" aria-labelledby="campaign-preview-modal-title">
            <header>
              <div>
                <p className="section-kicker">Send preview</p>
                <h2 id="campaign-preview-modal-title">Preview campaign email</h2>
              </div>
              <button type="button" onClick={() => setPreviewOpen(false)} aria-label="Close campaign preview">
                <X />
              </button>
            </header>
            <div className="campaign-modal-stack">
              <p className="campaign-recipient-summary">Recipients: {recipientSummary}</p>
              <div className={`campaign-preview is-${posterLayout}`}>
                <div
                  className="campaign-preview-hero"
                  style={campaignHeroImage ? { backgroundImage: `linear-gradient(90deg, rgba(0,0,0,0.94), rgba(0,0,0,0.62)), url("${campaignHeroImage}")` } : undefined}
                >
                  <img className="campaign-preview-brand" src="/jokaflix-mark.png" alt="JokaFlix" />
                  <h3>{subject}</h3>
                  <CampaignFormattedMessage text={body} />
                  <button type="button">{cta}</button>
                </div>
                <div className="campaign-preview-posters">
                  {posterItems.length ? posterItems.map((item, index) => (
                    <article
                      className={item.imageUrl ? "has-cover" : ""}
                      key={`modal-${item.title}-${index}`}
                      style={item.imageUrl ? { backgroundImage: `linear-gradient(180deg, rgba(0,0,0,0.06), rgba(0,0,0,0.88)), url("${item.imageUrl}")` } : undefined}
                    >
                      <strong>{item.title}</strong>
                    </article>
                  )) : (
                    <article>
                      <strong>Trending picks</strong>
                      <span>Campaign posters appear after analytics data is available.</span>
                    </article>
                  )}
                </div>
              </div>
              <div className="campaign-modal-actions">
                <Button type="button" variant="ghost" onClick={() => setPreviewOpen(false)}>Close preview</Button>
                <Button
                  className={`admin-refresh-button ${campaignSending ? "is-loading" : ""}`}
                  type="button"
                  onClick={sendCampaign}
                  disabled={campaignSending || (recipientMode === "selected" && selectedUserIds.length === 0)}
                >
                  {campaignSending ? <DashRing className="button-dash-ring" aria-label="Sending campaign" /> : <><Send /> Send campaign</>}
                </Button>
              </div>
            </div>
          </section>
        </div>
      )}
    </section>
  );
}

function AIManagerPage({ data }: { data: AnalyticsData | null }) {
  const [question, setQuestion] = React.useState("");
  const [messages, setMessages] = React.useState<ChatMessage[]>([
    {
      id: "intro",
      role: "assistant",
      content: "Ask me about JokaFlix analytics, online users, movie clicks, reports, leaderboards, content categories, or platform health.",
    },
  ]);
  const [loading, setLoading] = React.useState(false);
  const [listening, setListening] = React.useState(false);
  const recognitionRef = React.useRef<{ start: () => void; stop: () => void; onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null; onend: (() => void) | null; onerror: (() => void) | null } | null>(null);

  const toggleSpeechInput = () => {
    if (listening) { recognitionRef.current?.stop(); setListening(false); return; }
    const SpeechRecognitionCtor = (window as Window & { SpeechRecognition?: new () => typeof recognitionRef.current; webkitSpeechRecognition?: new () => typeof recognitionRef.current }).SpeechRecognition
      || (window as Window & { webkitSpeechRecognition?: new () => typeof recognitionRef.current }).webkitSpeechRecognition;
    if (!SpeechRecognitionCtor) { toast.error("Speech input is not supported in this browser."); return; }
    const recognition = new SpeechRecognitionCtor();
    if (!recognition) return;
    recognitionRef.current = recognition as NonNullable<typeof recognitionRef.current>;
    recognition.onresult = (event) => {
      const transcript = event.results[0]?.[0]?.transcript;
      if (transcript) setQuestion((current) => `${current}${current ? " " : ""}${transcript}`);
    };
    recognition.onend = () => setListening(false);
    recognition.onerror = () => { setListening(false); toast.error("Could not capture speech. Please try again."); };
    setListening(true);
    recognition.start();
  };

  const askAI = async () => {
    const trimmed = question.trim();
    if (!trimmed || loading) return;

    const userMessage: ChatMessage = { id: `user-${Date.now()}`, role: "user", content: trimmed };
    const assistantId = `assistant-${Date.now()}`;
    setMessages((current) => [...current, userMessage, { id: assistantId, role: "assistant", content: "", pending: true }]);
    setQuestion("");
    setLoading(true);
    try {
      const response = await fetch("/api/admin/ai", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: trimmed, duration: data?.period.duration, stream: true }),
      });
      if (!response.ok) {
        const payload = await response.json().catch(() => ({}));
        throw new Error(payload?.error || "Unable to ask AI Manager");
      }

      const reader = response.body?.getReader();
      if (!reader) throw new Error("AI Manager did not return a readable stream.");
      const decoder = new TextDecoder();
      let nextContent = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        nextContent += decoder.decode(value, { stream: true });
        setMessages((current) => current.map((message) => (
          message.id === assistantId ? { ...message, content: nextContent, pending: true } : message
        )));
      }

      const tail = decoder.decode();
      if (tail) nextContent += tail;
      setMessages((current) => current.map((message) => (
        message.id === assistantId ? { ...message, content: nextContent || "I could not produce an answer from the current dashboard data.", pending: false } : message
      )));
    } catch (askError) {
      setMessages((current) => current.map((message) => (
        message.id === assistantId
          ? { ...message, content: askError instanceof Error ? askError.message : "Unable to ask AI Manager", pending: false }
          : message
      )));
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="admin-console-ai-page" aria-label="AI Manager chat">
      <header className="admin-console-ai-page-header">
        <div>
          <h2>AI Manager</h2>
          <p className="section-kicker">Ask JokaFlix</p>
        </div>
        <div className="admin-console-ai-context">
          <span>{formatNumber(data?.summary.activeToday)} active today</span>
          <span>{formatNumber(data?.summary.clicksToday)} clicks today</span>
          <span>{formatNumber(data?.summary.totalUsers)} total users</span>
        </div>
      </header>

      <div className="admin-console-ai-chat">
        <div className="admin-console-chat-window" aria-live="polite">
          {messages.map((message, index) => (
            <article key={message.id} className={`admin-console-chat-bubble is-${message.role} ${message.pending && !message.content ? "is-thinking" : ""}`}>
              {!(message.pending && !message.content) && <span>{message.role === "assistant" ? "AI Manager" : "You"}</span>}
              {message.pending && !message.content ? <TypingDots /> : <FormattedMessage content={message.content} />}
              {message.pending && message.content && <TypingDots />}
              {index === 0 && message.role === "assistant" && (
                <div className="admin-console-ai-suggestions" aria-label="Suggested prompts">
                  <button type="button" onClick={() => setQuestion("How many users are online right now?")}>Show online users right now.</button>
                  <button type="button" onClick={() => setQuestion("Which movies got the most clicks today?")}>Summarize today&apos;s top movies.</button>
                  <button type="button" onClick={() => setQuestion("Which categories are performing best?")}>Compare the best categories.</button>
                </div>
              )}
            </article>
          ))}
        </div>
        <div className="admin-console-chat-composer">
          <div className="admin-console-chat-composer-field">
            <textarea
              value={question}
              onChange={(event) => setQuestion(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey) {
                  event.preventDefault();
                  void askAI();
                }
              }}
              placeholder="Ask anything about JokaFlix analytics..."
            />
            <button type="button" className={`admin-console-chat-mic ${listening ? "is-listening" : ""}`} onClick={toggleSpeechInput} aria-label={listening ? "Stop speech input" : "Start speech input"} title={listening ? "Stop speech input" : "Dictate a question"}><Activity /></button>
            <button type="button" onClick={() => void askAI()} disabled={loading || !question.trim()} aria-label="Send question to AI Manager">
              {loading ? <DashRing className="button-dash-ring" /> : <Send />}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

type FeedbackRow = { id: string; rating: number; review: string | null; created_at: string; user_label: string; email: string | null };
type DeletionRequestRow = { id: string; reason: string | null; status: string; created_at: string; updated_at: string; user_label: string; email: string | null };

function AdminFeedbackPage() {
  const [rows, setRows] = React.useState<FeedbackRow[]>([]);
  const [loading, setLoading] = React.useState(true);
  React.useEffect(() => { void fetch("/api/admin/feedback", { credentials: "include", cache: "no-store" }).then((response) => response.json()).then((payload) => setRows(payload.feedback || [])).catch(() => toast.error("Could not load feedback.")).finally(() => setLoading(false)); }, []);
  return <section className="admin-console-grid"><div className="admin-console-stat-grid"><StatCard label="Reviews" value={formatNumber(rows.length)} detail="all submitted ratings" icon={Heart} /><StatCard label="Average rating" value={rows.length ? `${(rows.reduce((sum, row) => sum + row.rating, 0) / rows.length).toFixed(1)} / 5` : "—"} detail="member satisfaction" icon={Trophy} /><StatCard label="Written reviews" value={formatNumber(rows.filter((row) => row.review?.trim()).length)} detail="feedback with comments" icon={FileText} /></div><Panel title="Member feedback" kicker="Ratings and reviews" icon={Heart} className="is-wide">{loading ? <AdminPageSkeleton section="feedback" /> : <PaginatedTable rows={rows} getRowKey={(row) => row.id} emptyLabel="No feedback has been submitted yet." columns={[{ key: "member", header: "Member", render: (row) => <><strong>{row.user_label}</strong><span>{row.email || ""}</span></> }, { key: "rating", header: "Rating", render: (row) => <span className="admin-feedback-stars">{"★".repeat(Math.max(0, Math.min(5, row.rating)))}{"☆".repeat(5 - Math.max(0, Math.min(5, row.rating)))}</span> }, { key: "review", header: "Review", render: (row) => row.review || "No written review" }, { key: "date", header: "Submitted", render: (row) => new Date(row.created_at).toLocaleString() }]} />}</Panel></section>;
}

function AccountDeletionRequestsPage() {
  const [rows, setRows] = React.useState<DeletionRequestRow[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [updatingId, setUpdatingId] = React.useState<string | null>(null);
  React.useEffect(() => { void fetch("/api/admin/account-deletion-requests", { credentials: "include", cache: "no-store" }).then((response) => response.json()).then((payload) => setRows(payload.requests || [])).catch(() => toast.error("Could not load account deletion requests.")).finally(() => setLoading(false)); }, []);
  const updateRequest = async (row: DeletionRequestRow, status: "reviewing" | "completed" | "cancelled") => {
    setUpdatingId(row.id);
    try {
      const response = await fetch("/api/admin/account-deletion-requests", { method: "PATCH", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: row.id, status }) });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload.error || "Could not update request.");
      setRows((current) => current.map((item) => item.id === row.id ? { ...item, status, updated_at: new Date().toISOString() } : item));
      toast.success(`Request marked ${status}.`);
    } catch (error) { toast.error(error instanceof Error ? error.message : "Could not update request."); }
    finally { setUpdatingId(null); }
  };
  return <section className="admin-console-grid"><div className="admin-console-stat-grid"><StatCard label="Open requests" value={formatNumber(rows.filter((row) => row.status === "pending" || row.status === "reviewing").length)} detail="pending member requests" icon={Trash2} /><StatCard label="Completed" value={formatNumber(rows.filter((row) => row.status === "completed").length)} detail="processed requests" icon={CheckCircle2} /><StatCard label="Total requests" value={formatNumber(rows.length)} detail="all time" icon={Users} /></div><Panel title="Account deletion requests" kicker="Privacy requests" icon={Trash2} className="is-wide">{loading ? <AdminPageSkeleton section="account-deletions" /> : <PaginatedTable rows={rows} getRowKey={(row) => row.id} emptyLabel="No account deletion requests." columns={[{ key: "member", header: "Member", render: (row) => <><strong>{row.user_label}</strong><span>{row.email || ""}</span></> }, { key: "reason", header: "Reason", render: (row) => row.reason || "Not provided" }, { key: "status", header: "Status", render: (row) => <span className={`admin-request-status is-${row.status}`}>{row.status}</span> }, { key: "date", header: "Requested", render: (row) => new Date(row.created_at).toLocaleString() }, { key: "actions", header: "Review", render: (row) => row.status === "completed" || row.status === "cancelled" ? <span className="admin-request-closed">Closed</span> : <div className="admin-request-actions"><Button size="sm" variant="outline" disabled={updatingId === row.id || row.status === "reviewing"} onClick={() => void updateRequest(row, "reviewing")}>Review</Button><Button size="sm" disabled={updatingId === row.id} onClick={() => void updateRequest(row, "completed")}>Complete</Button><Button size="sm" variant="ghost" disabled={updatingId === row.id} onClick={() => void updateRequest(row, "cancelled")}>Cancel</Button></div> }]} />}</Panel></section>;
}

function AdminSettingsPage({ admin }: { admin: AdminUser }) {
  const [digest, setDigest] = React.useState(false);
  const [compact, setCompact] = React.useState(false);
  React.useEffect(() => { setDigest(localStorage.getItem("jf-admin-digest") === "true"); setCompact(localStorage.getItem("jf-admin-compact") === "true"); }, []);
  const update = (key: string, value: boolean, setter: (value: boolean) => void) => { setter(value); localStorage.setItem(key, String(value)); toast.success("Preference saved"); };
  return <section className="admin-settings-layout"><div className="admin-settings-account"><span className="admin-settings-avatar">{(admin.name || admin.username || admin.email || "J").charAt(0).toUpperCase()}</span><div><strong>{admin.name || admin.username || "JokaFlix Admin"}</strong><p>{admin.email} · {admin.role}</p></div><Button variant="outline" onClick={() => window.location.assign("/admin?section=profile")}>Manage profile</Button></div><Panel title="Workspace preferences" kicker="Settings" icon={Gauge} className="is-wide"><div className="admin-settings-rows"><label><span><strong>Weekly admin digest</strong><small>Save this preference for future dashboard email summaries.</small></span><input type="checkbox" checked={digest} onChange={(event) => update("jf-admin-digest", event.target.checked, setDigest)} /></label><label><span><strong>Compact data tables</strong><small>Use tighter row spacing across dashboard tables.</small></span><input type="checkbox" checked={compact} onChange={(event) => update("jf-admin-compact", event.target.checked, setCompact)} /></label><div><span><strong>Dashboard color</strong><small>JokaFlix primary accent</small></span><span className="admin-settings-color"><i /> Red</span></div><div><span><strong>Time zone</strong><small>Timestamps follow your browser settings.</small></span><strong>{Intl.DateTimeFormat().resolvedOptions().timeZone}</strong></div></div></Panel><Panel title="Data and privacy" kicker="Platform" icon={FileText} className="is-wide"><p className="admin-settings-copy">Account deletion requests stay in review until an administrator completes them. This avoids removing member data without an explicit, verified processing step.</p><Button asChild variant="outline"><Link href="/account/delete">Open deletion request information</Link></Button></Panel></section>;
}

function HealthPage({ data }: { data: AnalyticsData | null }) {
  const activeRatio = data?.summary.totalUsers ? Math.min(100, Math.round(((data.summary.active30Days || 0) / data.summary.totalUsers) * 100)) : 0;
  const movieShare = data?.summary.totalClicks30Days ? Math.round(((data.summary.movieClicks30Days || 0) / data.summary.totalClicks30Days) * 100) : 0;
  const seriesShare = data?.summary.totalClicks30Days ? Math.round(((data.summary.seriesClicks30Days || 0) / data.summary.totalClicks30Days) * 100) : 0;
  const hasWeeklyTrend = hasValues(data?.weeklyTrend, ["clicks", "users"]);
  const hasActiveUsers = hasValues(data?.activeUsers, ["users"]);
  const hasMediaSplit = hasValues(data?.mediaSplit, ["value"]);
  const signalData = [
    { name: "Tracking", value: data?.summary.totalClicks30Days ?? 0 },
    { name: "Users", value: data?.summary.active30Days ?? 0 },
    { name: "Movies", value: data?.summary.moviesTouched30Days ?? 0 },
    { name: "Series", value: data?.summary.seriesTouched30Days ?? 0 },
  ];

  return (
    <section className="admin-console-grid">
      <Panel title="Platform Health" kicker="Operational" icon={Gauge} className="is-wide">
        <div className="admin-console-health-grid">
          <div>
            <span>{activeRatio}%</span>
            <strong>30 day user uptime</strong>
            <i style={{ width: `${activeRatio}%` }} />
          </div>
          <div>
            <span>{movieShare}%</span>
            <strong>movie share</strong>
            <i style={{ width: `${movieShare}%` }} />
          </div>
          <div>
            <span>{seriesShare}%</span>
            <strong>series share</strong>
            <i style={{ width: `${seriesShare}%` }} />
          </div>
        </div>
      </Panel>

      <Panel title="Health Trend" kicker="14 days" icon={LineChartIcon} className="is-wide">
        <ChartBox>
          {hasWeeklyTrend ? (
            <ChartContainer config={dashboardChartConfig} className="admin-shadcn-chart">
              <ComposedChart data={data?.weeklyTrend ?? []}>
                <CartesianGrid stroke="rgba(255,255,255,0.08)" vertical={false} />
                <XAxis dataKey="day" stroke="rgba(255,255,255,0.58)" tickLine={false} axisLine={false} />
                <YAxis stroke="rgba(255,255,255,0.58)" tickLine={false} axisLine={false} allowDecimals={false} tickFormatter={formatChartValue} width={38} />
                <ChartTooltip content={<ChartTooltipContent formatter={formatChartTooltip} />} contentStyle={tooltipStyle} />
                <ChartLegend />
                <Area type="monotone" dataKey="clicks" fill="var(--color-clicks)" fillOpacity={0.14} stroke="var(--color-clicks)" strokeWidth={3} />
                <Line type="monotone" dataKey="users" stroke="var(--color-users)" strokeWidth={3} dot={{ r: 4 }} />
              </ComposedChart>
            </ChartContainer>
          ) : (
            <EmptyChart label="Health trend appears after daily usage is tracked." />
          )}
        </ChartBox>
      </Panel>

      <Panel title="Daily User Uptime" kicker="7 days" icon={Users}>
        <ChartBox>
          {hasActiveUsers ? (
            <ChartContainer config={dashboardChartConfig} className="admin-shadcn-chart">
              <BarChart data={data?.activeUsers ?? []} barCategoryGap="5%" barGap={1}>
                <CartesianGrid stroke="rgba(255,255,255,0.08)" vertical={false} />
                <XAxis dataKey="day" stroke="rgba(255,255,255,0.58)" tickLine={false} axisLine={false} />
                <YAxis stroke="rgba(255,255,255,0.58)" tickLine={false} axisLine={false} allowDecimals={false} tickFormatter={formatChartValue} width={36} />
                <ChartTooltip content={<ChartTooltipContent formatter={formatChartTooltip} />} contentStyle={tooltipStyle} />
                <Bar dataKey="users" fill="var(--color-users)" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ChartContainer>
          ) : (
            <EmptyChart label="User uptime appears after user sessions are tracked." />
          )}
        </ChartBox>
      </Panel>

      <Panel title="Catalog Load" kicker="Signals" icon={Activity}>
        <ChartBox>
          <ChartContainer config={dashboardChartConfig} className="admin-shadcn-chart">
            <BarChart data={signalData} barCategoryGap="5%" barGap={1}>
              <CartesianGrid stroke="rgba(255,255,255,0.08)" vertical={false} />
              <XAxis dataKey="name" stroke="rgba(255,255,255,0.58)" tickLine={false} axisLine={false} tickFormatter={formatChartLabel} />
              <YAxis stroke="rgba(255,255,255,0.58)" tickLine={false} axisLine={false} allowDecimals={false} tickFormatter={formatChartValue} width={38} />
              <ChartTooltip content={<ChartTooltipContent formatter={formatChartTooltip} />} contentStyle={tooltipStyle} />
              <Bar dataKey="value" fill="var(--color-series)" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ChartContainer>
        </ChartBox>
      </Panel>

      <Panel title="Media Reliability Mix" kicker="Content health" icon={PieChartIcon}>
        <ChartBox>
          {hasMediaSplit ? (
            <ChartContainer config={dashboardChartConfig} className="admin-shadcn-chart">
              <PieChart>
                <Pie data={data?.mediaSplit ?? []} dataKey="value" nameKey="name" innerRadius={58} outerRadius={104} paddingAngle={5}>
                  {(data?.mediaSplit ?? []).map((entry, index) => (
                    <Cell key={entry.name} fill={chartColors[index % chartColors.length]} />
                  ))}
                </Pie>
                <ChartTooltip content={<ChartTooltipContent formatter={formatMediaTooltip} />} contentStyle={tooltipStyle} />
                <ChartLegend formatter={(value) => formatMediaType(String(value))} />
              </PieChart>
            </ChartContainer>
          ) : (
            <EmptyChart label="Content health mix appears after movie and series clicks." />
          )}
        </ChartBox>
      </Panel>

      <Panel title="System Signals" kicker="Status" icon={Activity}>
        <div className="admin-console-signal-list">
          <div><span />Tracking API</div>
          <div><span />Admin auth</div>
          <div><span />Neon database</div>
          <div><span />Charts renderer</div>
        </div>
      </Panel>
    </section>
  );
}

export default function AdminDashboard({ admin }: { admin: AdminUser }) {
  const mainRef = React.useRef<HTMLElement | null>(null);
  const analyticsRequestRef = React.useRef(0);
  const [data, setData] = React.useState<AnalyticsData | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [activeSection, setActiveSection] = React.useState<SectionId>(() => readQueryOption("section", "overview", sectionIds));
  const [selectedTitle, setSelectedTitle] = React.useState<SelectedAdminTitle | null>(null);
  React.useEffect(() => {
    const params = new URL(window.location.href).searchParams;
    const mediaType = params.get("mediaType");
    const tmdbId = params.get("tmdbId");
    if ((mediaType === "movie" || mediaType === "tv") && tmdbId && /^\d{1,12}$/.test(tmdbId)) {
      setSelectedTitle({ mediaType, tmdbId, title: params.get("title") || "Untitled" });
    }
  }, []);
  const [collapsed, setCollapsed] = React.useState(false);
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [duration, setDuration] = React.useState<AdminDuration>("last_30_days");
  const [dashboardSearch, setDashboardSearch] = React.useState("");
  const [searchOpen, setSearchOpen] = React.useState(false);
  const searchRef = React.useRef<HTMLInputElement | null>(null);

  React.useEffect(() => {
    document.body.classList.add("is-admin-console");
    return () => document.body.classList.remove("is-admin-console");
  }, []);

  React.useEffect(() => {
    const handleShortcut = (event: KeyboardEvent) => {
      const shortcutKey = event.key.toLowerCase();
      if ((event.metaKey || event.ctrlKey) && shortcutKey === "k") {
        event.preventDefault();
        searchRef.current?.focus();
        setSearchOpen(true);
      }
      if ((event.metaKey || event.ctrlKey) && (shortcutKey === "b" || event.code === "KeyB" || event.keyCode === 66)) {
        event.preventDefault();
        if (window.matchMedia("(max-width: 900px)").matches) setMobileOpen((value) => !value);
        else setCollapsed((value) => !value);
      }
      if (event.key === "Escape") setSearchOpen(false);
    };
    document.addEventListener("keydown", handleShortcut, true);
    return () => document.removeEventListener("keydown", handleShortcut, true);
  }, []);

  const loadAnalytics = React.useCallback(async (nextDuration = duration) => {
    const requestId = analyticsRequestRef.current + 1;
    analyticsRequestRef.current = requestId;
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(`/api/admin/analytics?duration=${encodeURIComponent(nextDuration)}`, { credentials: "include", cache: "no-store" });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload?.error || "Unable to load analytics");
      if (requestId !== analyticsRequestRef.current) return;
      setData(payload as AnalyticsData);
    } catch (loadError) {
      if (requestId !== analyticsRequestRef.current) return;
      setError(loadError instanceof Error ? loadError.message : "Unable to load analytics");
    } finally {
      if (requestId === analyticsRequestRef.current) setLoading(false);
    }
  }, [duration]);

  React.useEffect(() => {
    void loadAnalytics(duration);
  }, [duration, loadAnalytics]);

  React.useEffect(() => {
    const root = mainRef.current;
    if (!root) return;

    const targets = Array.from(
      root.querySelectorAll<HTMLElement>(
        [
          ".admin-console-topbar",
          ".admin-console-tabs",
          ".admin-console-page-actions",
          ".admin-console-stat",
          ".admin-console-panel",
          ".admin-profile-hero",
          ".admin-profile-section",
          ".admin-profile-chart-card",
          ".admin-console-report-card",
          ".admin-console-template-card",
          ".admin-console-table-wrap",
          ".admin-console-ai-page",
          ".admin-console-error",
        ].join(", ")
      )
    );

    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    targets.forEach((target, index) => {
      target.classList.add("admin-reveal");
      target.style.setProperty("--admin-reveal-index", String(Math.min(index, 10)));
      if (prefersReducedMotion) target.classList.add("is-visible");
    });

    if (prefersReducedMotion) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        });
      },
      { root: null, rootMargin: "0px 0px -8% 0px", threshold: 0.12 }
    );

    targets.forEach((target) => observer.observe(target));
    return () => observer.disconnect();
  }, [activeSection, data, loading, error]);

  const setDashboardSection = React.useCallback((section: SectionId) => {
    setActiveSection(section);
    setSelectedTitle(null);
    updateDashboardQuery({ section: section === "overview" ? null : section, mediaType: null, tmdbId: null, title: null });
  }, []);

  const selectDashboardTitle = React.useCallback((item: TitleRank, mediaType: "movie" | "tv") => {
    if (!item.tmdb_id) return;
    setActiveSection("content");
    setSelectedTitle({ mediaType, tmdbId: item.tmdb_id, title: item.title });
    updateDashboardQuery({ section: "content", mediaType, tmdbId: item.tmdb_id, title: item.title });
  }, []);

  const clearDashboardTitle = React.useCallback(() => {
    setSelectedTitle(null);
    updateDashboardQuery({ section: "content", mediaType: null, tmdbId: null, title: null });
  }, []);

  const handleDurationChange = React.useCallback((nextDuration: AdminDuration) => {
    setDuration(nextDuration);
    setData((current) => current ? { ...current, period: { duration: nextDuration, label: durationOptions.find((option) => option.id === nextDuration)?.label || current.period.label } } : current);
  }, []);

  const activePage = selectedTitle && activeSection === "content" ? { label: "Title analytics" } : activeSection === "profile" ? { label: "Admin Profile" } : navItems.find((item) => item.id === activeSection) ?? navItems[0];
  const searchResults = navItems.filter((item) => item.label.toLowerCase().includes(dashboardSearch.trim().toLowerCase()));

  return (
    <main className={`admin-console-page ${collapsed ? "is-nav-collapsed" : ""} ${mobileOpen ? "is-mobile-nav-open" : ""}`}>
      <AdminSidenav
        activeSection={activeSection}
        collapsed={collapsed}
        mobileOpen={mobileOpen}
        setActiveSection={setDashboardSection}
        setMobileOpen={setMobileOpen}
      />
      <div className="admin-console-commandbar" aria-label="Dashboard tools">
        <button
          type="button"
          className="admin-console-nav-toggle"
          onClick={() => window.matchMedia("(max-width: 900px)").matches ? setMobileOpen(true) : setCollapsed((value) => !value)}
          aria-label="Toggle admin navigation (⌘/Ctrl+B)"
        >
          {collapsed ? <PanelLeftOpen /> : <PanelLeftClose />}
        </button>
        <div className={`admin-console-search ${searchOpen ? "is-open" : ""}`}>
          <Search aria-hidden="true" />
          <input
            ref={searchRef}
            value={dashboardSearch}
            onChange={(event) => setDashboardSearch(event.target.value)}
            onFocus={() => setSearchOpen(true)}
            onBlur={() => window.setTimeout(() => setSearchOpen(false), 120)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && searchResults[0]) {
                setDashboardSection(searchResults[0].id);
                setDashboardSearch("");
                setSearchOpen(false);
              }
            }}
            placeholder="Search dashboard…"
            aria-label="Search dashboard pages"
            aria-expanded={searchOpen}
          />
          <kbd>⌘ K</kbd>
          {searchOpen && dashboardSearch.trim() && (
            <div className="admin-console-search-results" role="listbox" aria-label="Dashboard pages">
              {searchResults.length ? searchResults.map(({ id, label, icon: Icon }) => (
                <button
                  type="button"
                  key={id}
                  role="option"
                  aria-selected={activeSection === id}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => { setDashboardSection(id); setDashboardSearch(""); setSearchOpen(false); searchRef.current?.blur(); }}
                >
                  <Icon />{label}<ChevronRight />
                </button>
              )) : <p>No dashboard pages found.</p>}
            </div>
          )}
        </div>
        <div className="admin-console-commandbar-spacer" />
        <div className="admin-console-theme-toggle"><ThemeToggle /></div>
        <AdminAccountMenu admin={admin} onViewProfile={() => setDashboardSection("profile")} />
      </div>
      <section className="admin-console-main" ref={mainRef}>
        <header className="admin-console-topbar">
          <div>
            <p className="admin-console-breadcrumb">Platform <span>/</span> {activePage.label}</p>
            <h1>{activePage.label}</h1>
            <span>{activeSection === "overview" ? "Your JokaFlix platform at a glance." : `${admin.username || admin.name || admin.email} · ${data?.period.label || "Last 30 days"} analytics`}</span>
          </div>
          <div className="admin-console-topbar-actions">
            <div className="admin-console-filter">
            <AdminDropdown label="Duration" showLabel={false} value={duration} options={durationOptions} onChange={handleDurationChange} />
            </div>
          </div>
        </header>

        {error && <div className="admin-console-error">{error}</div>}
        {loading ? (
          <AdminPageSkeleton section={activeSection} />
        ) : (
          <div className="admin-console-section-enter" key={`${activeSection}-${data?.period.duration || duration}`}>
            {activeSection === "overview" && <DashboardWelcomeHero />}
      {activeSection !== "users" && !selectedTitle && !["ai", "campaign", "settings", "feedback", "account-deletions", "audit"].includes(activeSection) && <DashboardStatStrip metrics={dashboardMetrics(activeSection, data)} />}
            {activeSection === "overview" && <OverviewPage data={data} onSelectTitle={selectDashboardTitle} />}
            {activeSection === "traffic" && <TrafficPage data={data} />}
            {activeSection === "content" && (selectedTitle ? <TitleAnalyticsPage selectedTitle={selectedTitle} onBack={clearDashboardTitle} /> : <ContentPage data={data} onSelectTitle={selectDashboardTitle} />)}
            {activeSection === "users" && <UsersPage data={data} />}
            {activeSection === "leaderboards" && <LeaderboardsPage data={data} onSelectTitle={selectDashboardTitle} />}
            {activeSection === "audit" && <AuditLogsPage data={data} />}
            {activeSection === "reports" && <ReportsPage data={data} />}
            {activeSection === "campaign" && <CampaignPage data={data} />}
            {activeSection === "ai" && <AIManagerPage data={data} />}
            {activeSection === "settings" && <AdminSettingsPage admin={admin} />}
            {activeSection === "feedback" && <AdminFeedbackPage />}
            {activeSection === "account-deletions" && <AccountDeletionRequestsPage />}
            {activeSection === "profile" && <AdminProfilePage admin={admin} data={data} />}
          </div>
        )}
      </section>
      <AdminActionModal />
    </main>
  );
}
