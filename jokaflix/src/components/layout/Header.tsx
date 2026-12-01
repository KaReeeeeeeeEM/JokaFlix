"use client";

import { Button } from "../ui/button";
import BrandMark from "../brand/BrandMark";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Dialog, DialogContent, DialogTitle } from "../ui/dialog";
import React from "react";
import { Bookmark, Film, Grid3X3, Home, QrCode, Search, Tv, User, UsersRound, type LucideIcon } from "lucide-react";
import { authClient } from "../../lib/auth-client";
import { AUTH_CHANGED_EVENT, type AuthChangeDetail } from "../../lib/auth-events";

type AudioWindow = Window & {
  webkitAudioContext?: typeof AudioContext;
};

type ProfileSessionEvent = CustomEvent<AuthChangeDetail>;

export default function Header() {
  const router = useRouter();
  const pathname = usePathname() ?? "/";
  const searchParams = useSearchParams();
  const [qrOpen, setQROpen] = React.useState(false);
  const [isIsland, setIsIsland] = React.useState(false);
  const [profile, setProfile] = React.useState<{ avatar_url?: string | null } | null>(null);
  const session = authClient.useSession();
  const user = session.data?.user as { name?: string | null; username?: string | null; email?: string | null; role?: string | null } | undefined;
  const displayName = user?.username || user?.name || user?.email || "JokaFlix user";
  const initials = displayName.trim().slice(0, 1).toUpperCase() || "J";
  const isNavActive = (href: string) => {
    if (href === "/") return pathname === "/";
    if (href === "/movies") return pathname === "/movies" || pathname.startsWith("/movies/") || pathname.startsWith("/movie/");
    if (href === "/series") return pathname === "/series" || pathname.startsWith("/series/");
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  const qrUrl = process.env.NEXT_PUBLIC_APP_URL || "https://joka-flix.vercel.app";
  const qrImg = `https://quickchart.io/qr?text=${encodeURIComponent(qrUrl)}`;

  const loadProfile = React.useCallback(async (allowSessionRefresh = false) => {
    if (!allowSessionRefresh && !session.data?.user) {
      setProfile(null);
      return;
    }
    const response = await fetch("/api/me", { credentials: "include" });
    const data = await response.json().catch(() => ({}));
    if (!data.user) {
      setProfile(null);
      return;
    }
    setProfile(data.profile || null);
  }, [session.data?.user]);

  React.useEffect(() => {
    void loadProfile();
  }, [loadProfile]);

  React.useEffect(() => {
    const authListener = async (event: Event) => {
      const detail = (event as ProfileSessionEvent).detail;
      if (detail?.signedOut) {
        setProfile(null);
        await session.refetch();
        return;
      }
      if (detail?.user) {
        setProfile(detail.profile || null);
      }
      await session.refetch();
      await loadProfile(true);
    };
    const profileListener = () => void loadProfile(true);
    window.addEventListener(AUTH_CHANGED_EVENT, authListener);
    window.addEventListener("jokaflix:profile-updated", profileListener);
    return () => {
      window.removeEventListener(AUTH_CHANGED_EVENT, authListener);
      window.removeEventListener("jokaflix:profile-updated", profileListener);
    };
  }, [loadProfile, session]);

  React.useEffect(() => {
    let frame = 0;
    let observer: IntersectionObserver | null = null;
    const laptopQuery = window.matchMedia("(min-width: 1024px)");

    const updateFromScroll = () => {
      window.cancelAnimationFrame(frame);
      frame = window.requestAnimationFrame(() => setIsIsland(window.scrollY > 140));
    };

    const connect = () => {
      if (!laptopQuery.matches) {
        setIsIsland(false);
        return;
      }

      const hero = document.querySelector<HTMLElement>(
        ".cinema-home-hero, .page-hero, .movies-page-hero, .actors-page-hero, .genres-page-hero, .detail-cinema-shell"
      );

      if (!hero) {
        updateFromScroll();
        window.addEventListener("scroll", updateFromScroll, { passive: true });
        return;
      }

      observer = new IntersectionObserver(
        ([entry]) => setIsIsland(!entry.isIntersecting || entry.boundingClientRect.bottom <= 92),
        { rootMargin: "-92px 0px 0px 0px", threshold: [0, 0.01] }
      );
      observer.observe(hero);
    };

    const handleViewportChange = () => {
      observer?.disconnect();
      observer = null;
      window.removeEventListener("scroll", updateFromScroll);
      setIsIsland(false);
      connect();
    };

    const timer = window.setTimeout(connect, 80);
    laptopQuery.addEventListener("change", handleViewportChange);
    return () => {
      window.clearTimeout(timer);
      window.cancelAnimationFrame(frame);
      window.removeEventListener("scroll", updateFromScroll);
      laptopQuery.removeEventListener("change", handleViewportChange);
      observer?.disconnect();
    };
  }, [pathname]);

  const handleSearch = () => {
    const params = new URLSearchParams(searchParams?.toString());
    params.set("search", "1");
    router.push(`${pathname}?${params.toString()}`, { scroll: false });
  };

  const handleMobileNavFeedback = () => {
    if (typeof window === "undefined") return;

    if ("vibrate" in navigator) {
      navigator.vibrate?.(18);
    }

    try {
      const AudioContextClass = window.AudioContext || (window as AudioWindow).webkitAudioContext;
      if (!AudioContextClass) return;

      const audioContext = new AudioContextClass();
      const oscillator = audioContext.createOscillator();
      const gain = audioContext.createGain();
      const now = audioContext.currentTime;

      oscillator.type = "sine";
      oscillator.frequency.setValueAtTime(720, now);
      oscillator.frequency.exponentialRampToValueAtTime(420, now + 0.045);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.055, now + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.07);

      oscillator.connect(gain);
      gain.connect(audioContext.destination);
      oscillator.start(now);
      oscillator.stop(now + 0.075);
      window.setTimeout(() => audioContext.close(), 140);
    } catch {
      // Mobile browsers can block audio even inside gestures; haptics still runs where supported.
    }
  };

  const openAccount = () => {
    if (!session.data?.user) {
      router.push(`/signin?next=${encodeURIComponent(pathname)}`);
      return;
    }
    router.push(user?.role === "superadmin" || user?.role === "admin" ? "/admin" : "/profile");
  };

  const mobileLinks: { label: string; href: string; icon: LucideIcon }[] = [
    { label: "Home", href: "/", icon: Home },
    { label: "Movies", href: "/movies", icon: Film },
    { label: "Series", href: "/series", icon: Tv },
    { label: "Actors", href: "/actors", icon: UsersRound },
    { label: "Genres", href: "/genres", icon: Grid3X3 },
  ];

  return (
    <>
      <header className={`site-header fixed left-0 right-0 top-0 z-30 mx-auto flex w-full items-center justify-between px-4 py-5 md:px-10 ${isIsland ? "is-island" : ""}`}>
        <Link className="header-brand" href="/" aria-label="JokaFlix home">
          <BrandMark className="header-brand-mark" size={50} priority />
          <span>JokaFlix</span>
        </Link>
        <nav className="header-primary-nav hidden items-center rounded-full border border-[var(--app-border)] bg-[var(--app-panel)] p-1 text-xs font-semibold text-[var(--app-muted)] shadow-2xl shadow-black/10 backdrop-blur-xl lg:flex">
          {[
            ["Home", "/"],
            ["Movies", "/movies"],
            ["Series", "/series"],
            ["Actors", "/actors"],
            ["Genres", "/genres"],
          ].map(([label, href]) => (
            <Link
              className={`header-primary-link rounded-full px-5 py-2 transition hover:text-[#e50914] ${
                isNavActive(href) ? "bg-gradient-to-r from-[#b20710] to-[#e50914] text-white" : ""
              }`}
              href={href}
              key={label}
            >
              {label}
            </Link>
          ))}
        </nav>
        <div className="header-actions flex items-center gap-2">
          <Button variant="ghost" size="icon" onClick={handleSearch} className="header-icon-button" aria-label="Search">
            <Search />
          </Button>
          <Button asChild variant="ghost" className="header-watchlist-button hidden xl:inline-flex">
            <Link href={session.data?.user ? "/profile" : `/signin?next=${encodeURIComponent(pathname)}`}>
              <Bookmark /> My List
            </Link>
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={openAccount}
            className={`header-avatar-button ${session.data?.user ? "is-authenticated" : ""}`}
            aria-label={session.data?.user ? "Account profile image" : "Sign in"}
          >
            {session.data?.user && profile?.avatar_url ? (
              <img src={profile.avatar_url} alt="" />
            ) : session.data?.user ? (
              <span>{initials}</span>
            ) : (
              <User />
            )}
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="header-icon-button header-qr-button hidden xl:grid"
            onClick={() => setQROpen(true)}
            aria-label="Share QR"
          >
            <QrCode />
          </Button>
          {/* <Button variant="ghost" size="icon" onClick={onWatchlist} aria-label="Watchlist">
            <svg xmlns="http://www.w3.org/2000/svg" fill="red" viewBox="0 0 24 24" strokeWidth={1.5} stroke="red" className="w-7 h-7">
              <path strokeLinecap="round" strokeLinejoin="round" d="M17.593 3.322c1.1.128 1.907 1.077 1.907 2.185V21L12 17.25 4.5 21V5.507c0-1.108.806-2.057 1.907-2.185a48.507 48.507 0 0 1 11.186 0Z" />
            </svg>
          </Button> */}
          {/* <ThemeToggle /> */}
        </div>
      </header>
      <Dialog open={qrOpen} onOpenChange={setQROpen}>
        <DialogContent className="flex flex-col items-center justify-center gap-4 rounded-lg border-[var(--app-border)] bg-[var(--app-panel-strong)] p-8">
          <DialogTitle>
            <span className="text-lg font-bold text-[#e50914]">Scan to visit JokaFlix</span>
          </DialogTitle>
          <img
            src={qrImg}
            alt="JokaFlix QR Code"
            className="w-48 h-48 bg-white rounded-lg"
            style={{ imageRendering: "pixelated" }}
          />
          <span className="text-xs text-gray-400 break-all">{qrUrl}</span>
        </DialogContent>
      </Dialog>
      <nav className="mobile-bottom-nav lg:hidden" aria-label="Primary mobile navigation">
        {mobileLinks.map(({ label, href, icon: NavIcon }) => {
          return (
            <Link
              className={`mobile-bottom-link ${isNavActive(href) ? "is-active" : ""}`}
              href={href}
              key={label}
              onClick={handleMobileNavFeedback}
            >
              <NavIcon className="h-5 w-5" />
              <span>{label}</span>
            </Link>
          );
        })}
      </nav>
    </>
  );
}
