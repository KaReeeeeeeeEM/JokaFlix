"use client";

import * as React from "react";
import Link from "next/link";
import Image from "next/image";
import { Bell, Bookmark, Clock, Fingerprint, KeyRound, MoreVertical, Save, Star, Trash2, User } from "lucide-react";
import { toast } from "react-hot-toast";
import { Button } from "../components/ui/button";
import { authClient } from "../lib/auth-client";
import { AUTH_CHANGED_EVENT, type AuthChangeDetail } from "../lib/auth-events";
import { Dialog, DialogContent, DialogTitle } from "../components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "../components/ui/dropdown-menu";
import ContinueWatchingRail, { type ContinueWatchingItem } from "../components/profile/ContinueWatchingRail";
import PersonalizedRecommendations from "../components/global/recommendations/PersonalizedRecommendations";
import { Ripple } from "../components/ui/ripple";
import PushNotificationSettings from "../components/profile/PushNotificationSettings";
import { DashRing } from "../components/ui/dash-ring";

type ProfileTitleItem = ContinueWatchingItem & {
  media_type: "movie" | "tv";
  tmdb_id: string | number;
  title?: string | null;
  poster_path?: string | null;
  backdrop_path?: string | null;
  season?: number | null;
  episode?: number | null;
  rating?: string | number | null;
};

type ProfileUser = {
  id?: string;
  username?: string | null;
  name?: string | null;
  email?: string | null;
};

type ProfileData = {
  user?: ProfileUser | null;
  profile?: {
    avatar_url?: string | null;
  } | null;
  continueWatching?: ProfileTitleItem[];
  watchLater?: ProfileTitleItem[];
  ratings?: ProfileTitleItem[];
};

function posterUrl(path?: string | null) {
  return path ? `https://image.tmdb.org/t/p/w500${path}` : "";
}

function titleHref(item: ProfileTitleItem) {
  return `/${item.media_type === "tv" ? "series" : "movie"}/${item.tmdb_id}`;
}

function EmptyProfileRail({ message }: { message: string }) {
  return (
    <div className="profile-empty-rail">
      <p>{message}</p>
    </div>
  );
}

function ProfileSkeleton() {
  return (
    <main className="profile-page platform-loading-page" role="status" aria-label="Loading profile">
      <Ripple />
    </main>
  );
}

export default function ProfilePage() {
  const [data, setData] = React.useState<ProfileData | null>(null);
  const [avatarUrl, setAvatarUrl] = React.useState("");
  const [avatarSaving, setAvatarSaving] = React.useState(false);
  const [avatarOpen, setAvatarOpen] = React.useState(false);
  const [activeTab, setActiveTab] = React.useState("continue");
  const [passkeyLoading, setPasskeyLoading] = React.useState(false);

  const loadProfile = React.useCallback(() => {
    return fetch("/api/me", { credentials: "include", cache: "no-store" })
      .then((response) => response.json())
      .then((result) => {
        setData(result);
        setAvatarUrl(result?.profile?.avatar_url || "");
      })
      .catch(() => setData({ user: null }));
  }, []);

  React.useEffect(() => {
    void loadProfile();
  }, [loadProfile]);

  React.useEffect(() => {
    const refreshProfile = (event?: Event) => {
      const detail = event && "detail" in event ? (event as CustomEvent<AuthChangeDetail>).detail : undefined;
      if (detail?.signedOut) {
        setData({ user: null });
        setAvatarUrl("");
        setAvatarOpen(false);
        return;
      }
      void loadProfile();
    };
    const refreshWhenVisible = () => {
      if (document.visibilityState === "visible") void loadProfile();
    };

    window.addEventListener("jokaflix:watch-later-updated", refreshProfile);
    window.addEventListener(AUTH_CHANGED_EVENT, refreshProfile);
    window.addEventListener("storage", refreshProfile);
    window.addEventListener("focus", refreshProfile);
    document.addEventListener("visibilitychange", refreshWhenVisible);

    return () => {
      window.removeEventListener("jokaflix:watch-later-updated", refreshProfile);
      window.removeEventListener(AUTH_CHANGED_EVENT, refreshProfile);
      window.removeEventListener("storage", refreshProfile);
      window.removeEventListener("focus", refreshProfile);
      document.removeEventListener("visibilitychange", refreshWhenVisible);
    };
  }, [loadProfile]);

  const addPasskey = async () => {
    setPasskeyLoading(true);
    try {
    const result = await authClient.passkey.addPasskey({ name: "JokaFlix passkey", authenticatorAttachment: "platform" });
    if (result.error) {
      toast.error(result.error.message || "Could not update your profile");
      return;
    }
    toast.success("Passkey added");
    } finally { setPasskeyLoading(false); }
  };

  const removeWatchLater = async (item: ProfileTitleItem) => {
    const previous = data?.watchLater || [];
    setData((current) => current ? {
      ...current,
      watchLater: (current.watchLater || []).filter(
        (title) => !(String(title.tmdb_id) === String(item.tmdb_id) && title.media_type === item.media_type)
      ),
    } : current);

    const response = await fetch("/api/user/title", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({
        action: "remove-watch-later",
        tmdbId: item.tmdb_id,
        mediaType: item.media_type,
        title: item.title || "Untitled",
        posterPath: item.poster_path || null,
        backdropPath: item.backdrop_path || null,
      }),
    });

    if (!response.ok) {
      setData((current) => current ? { ...current, watchLater: previous } : current);
      const result = await response.json().catch(() => ({}));
      toast.error(result?.error || "Could not remove from watch later");
      return;
    }

    toast.success("Removed from watch later");
  };

  const saveAvatar = async () => {
    setAvatarSaving(true);
    try {
      const response = await fetch("/api/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ avatarUrl }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result?.error || "Unable to save profile image");
      setData((current) => current ? { ...current, profile: { ...(current.profile || {}), avatar_url: avatarUrl.trim() || null } } : current);
      window.dispatchEvent(new Event("jokaflix:profile-updated"));
      toast.success("Profile image updated");
      setAvatarOpen(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to save profile image");
    } finally {
      setAvatarSaving(false);
    }
  };

  if (!data) {
    return <ProfileSkeleton />;
  }

  if (!data.user) {
    return (
      <main className="profile-page">
        <section className="profile-empty">
          <User />
          <h1>Sign in to see your profile</h1>
          <p>Your ratings, watch later list, and progress will appear here.</p>
          <Button asChild>
            <Link href="/signin?next=/profile">Sign in</Link>
          </Button>
        </section>
      </main>
    );
  }

  const user = data.user;
  const displayName = user.username || user.name || "JokaFlix user";
  const initials = displayName.trim().slice(0, 1).toUpperCase() || "J";
  const continueWatching = data.continueWatching || [];
  const watchLater = data.watchLater || [];
  const ratings = data.ratings || [];
  const tabs = [
    { id: "continue", label: "Continue Watching", icon: Clock, count: continueWatching.length },
    { id: "later", label: "Watch Later", icon: Bookmark, count: watchLater.length },
    { id: "ratings", label: "Your Ratings", icon: Star, count: ratings.length },
    { id: "notifications", label: "Notifications", icon: Bell },
    { id: "security", label: "Security", icon: Fingerprint },
  ];

  return (
    <main className="profile-page">
      <section className="profile-hero reveal-up">
        <div className="profile-identity">
          <button type="button" className="profile-avatar" onClick={() => setAvatarOpen(true)} aria-label="Change profile image">
            {data.profile?.avatar_url ? <img src={data.profile.avatar_url} alt="" /> : <span>{initials}</span>}
          </button>
          <div>
            <p className="section-kicker">Profile</p>
            <h1>{displayName}</h1>
            <p>{user.email}</p>
          </div>
        </div>
        <section className="profile-stats-row" aria-label="Your JokaFlix activity">
          <div><strong>{continueWatching.length}</strong><span>In progress</span></div>
          <div><strong>{watchLater.length}</strong><span>Saved titles</span></div>
          <div><strong>{ratings.length}</strong><span>Your ratings</span></div>
        </section>
      </section>

      <Dialog open={avatarOpen} onOpenChange={setAvatarOpen}>
        <DialogContent className="avatar-dialog" showCloseButton>
          <Image src="/illustrations/modal-profile.jpg" alt="A movie fan choosing a profile avatar" className="modal-illustration modal-illustration-profile" width={960} height={540} quality={75} />
          <DialogTitle>Profile Image</DialogTitle>
          <div className="avatar-preview">
            {avatarUrl ? <img src={avatarUrl} alt="" /> : <span>{initials}</span>}
          </div>
          <label className="avatar-url-field">
            <span>Image URL</span>
            <input value={avatarUrl} onChange={(event) => setAvatarUrl(event.target.value)} placeholder="https://example.com/avatar.jpg" />
          </label>
          <div className="avatar-dialog-actions">
            <Button variant="ghost" onClick={() => setAvatarUrl("")}>Remove image</Button>
            <Button className="auth-primary-button" onClick={saveAvatar} disabled={avatarSaving}>
              {avatarSaving ? <DashRing className="button-dash-ring" /> : <Save />}
              Save image
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <nav className="profile-tabs" aria-label="Profile sections" role="tablist">
        {tabs.map(({ id, label, icon: Icon, count }) => <button key={id} type="button" role="tab" aria-selected={activeTab === id} className={activeTab === id ? "is-active" : ""} onClick={() => setActiveTab(id)}><Icon /><span>{label}</span>{count !== undefined && <small>{count}</small>}</button>)}
      </nav>

      {activeTab === "continue" && <section className="profile-section profile-tab-panel" role="tabpanel">
        <div className="profile-section-title"><Clock /><h2>Continue Watching</h2></div>
        <ContinueWatchingRail items={continueWatching} />
        <PersonalizedRecommendations placement="profile" />
      </section>}

      {activeTab === "later" && <section className="profile-section profile-tab-panel" role="tabpanel">
        <div className="profile-section-title">
          <Bookmark />
          <h2>Watch Later</h2>
        </div>
        <div className="profile-rail profile-rail-horizontal">
          {watchLater.length ? watchLater.map((item) => (
            <article className="profile-title-card-shell" key={`${item.media_type}-${item.tmdb_id}`}>
              <Link href={titleHref(item)} className="profile-title-card">
                {posterUrl(item.backdrop_path || item.poster_path) && <Image src={posterUrl(item.backdrop_path || item.poster_path)} alt="" width={500} height={281} sizes="(max-width: 640px) 72vw, 220px" quality={75} />}
                <span>{item.title}</span>
                <small>{item.media_type === "tv" ? "Series" : "Movie"}</small>
              </Link>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button type="button" className="profile-card-menu-trigger" aria-label={`Open actions for ${item.title || item.tmdb_id}`}>
                    <MoreVertical className="h-4 w-4" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="profile-card-menu">
                  <DropdownMenuItem
                    variant="destructive"
                    className="profile-card-menu-item"
                    onSelect={() => void removeWatchLater(item)}
                  >
                    <Trash2 className="h-4 w-4" />
                    Remove from watch later
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </article>
          )) : <EmptyProfileRail message="No saved movies yet" />}
        </div>
      </section>}

      {activeTab === "ratings" && <section className="profile-section profile-tab-panel" role="tabpanel">
        <div className="profile-section-title">
          <Star />
          <h2>Your Ratings</h2>
        </div>
        <div className="profile-rail profile-rail-horizontal">
          {ratings.length ? ratings.map((item) => (
            <Link href={titleHref(item)} className="profile-title-card" key={`${item.media_type}-${item.tmdb_id}`}>
              {posterUrl(item.backdrop_path || item.poster_path) && <Image src={posterUrl(item.backdrop_path || item.poster_path)} alt="" width={500} height={281} sizes="(max-width: 640px) 72vw, 220px" quality={75} />}
              <span>{item.title || item.tmdb_id}</span>
              <small>{Number(item.rating).toFixed(1)} / 10</small>
            </Link>
          )) : <EmptyProfileRail message="No ratings yet" />}
        </div>
      </section>}
      {activeTab === "notifications" && <section className="profile-section profile-tab-panel" role="tabpanel"><div className="profile-section-title"><Bell /><h2>Notifications</h2></div><PushNotificationSettings /></section>}
      {activeTab === "security" && <section className="profile-section profile-tab-panel profile-security-panel" role="tabpanel"><div className="profile-section-title"><Fingerprint /><h2>Security</h2></div><div className="profile-security-card"><div><KeyRound /><div><strong>Passkey sign in</strong><p>Use Face ID, Touch ID, or your device screen lock for faster sign-in.</p></div></div><Button onClick={addPasskey} disabled={passkeyLoading}>{passkeyLoading ? <DashRing className="button-dash-ring" /> : <KeyRound />} Add a passkey</Button></div></section>}
    </main>
  );
}
