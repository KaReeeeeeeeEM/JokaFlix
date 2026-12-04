"use client";

import { Button } from "../ui/button";
import BrandMark from "../brand/BrandMark";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Dialog, DialogContent, DialogTitle } from "../ui/dialog";
import React from "react";
import { Bookmark, CalendarRange, Film, Grid3X3, Home, LogOut, QrCode, Search, Settings, Tv, User, UsersRound, type LucideIcon } from "lucide-react";
import { authClient } from "../../lib/auth-client";
import { AUTH_CHANGED_EVENT, notifyAuthChanged, type AuthChangeDetail } from "../../lib/auth-events";
import HolidayCountdown from "../global/HolidayCountdown";
import { ThemeToggle } from "../global/header/theme-toggle";
import { toast } from "react-hot-toast";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "../ui/dropdown-menu";
import { DashRing } from "../ui/dash-ring";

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
  const [isSigningOut, setIsSigningOut] = React.useState(false);
  const session = authClient.useSession();
  const user = session.data?.user as { name?: string | null; username?: string | null; email?: string | null; role?: string | null } | undefined;
  const displayName = user?.username || user?.name || user?.email || "JokaFlix user";
  const initials = displayName.trim().slice(0, 1).toUpperCase() || "J";
  const seasonalMark = React.useMemo(() => {
    const now = new Date();
    if (now.getMonth() === 11 && now.getDate() === 9) return "🇹🇿";
    if (now.getMonth() === 11 && now.getDate() >= 1 && now.getDate() <= 26) return "christmas";
    if (now.getMonth() === 3 && now.getDate() === 26) return "🌿";
    if (now.getMonth() === 4 && now.getDate() === 25) return "🌍";
    try {
      const parts = Object.fromEntries(new Intl.DateTimeFormat("en-u-ca-islamic-umalqura", { month: "numeric", day: "numeric" }).formatToParts(now).map((part) => [part.type, part.value]));
      if (parts.month === "9") return "☾";
      if (parts.month === "10" && parts.day === "1") return "✦";
    } catch { /* keep the standard navbar mark */ }
    if (now.getMonth() === 9 && now.getDate() >= 25) return "🎃";
    if (now.getMonth() === 1 && now.getDate() >= 12 && now.getDate() <= 14) return "♥";
    if (now.getMonth() === 0 && now.getDate() <= 2) return "🎆";
    return null;
  }, []);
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

  const handleSignOut = async () => {
    if (isSigningOut) return;
    setIsSigningOut(true);
    try {
      const result = await authClient.signOut();
      if (result.error) throw new Error(result.error.message || "Could not sign out");
      notifyAuthChanged({ signedOut: true, user: null, profile: null });
      toast.success("Signed out");
      window.location.replace("/");
    } catch {
      toast.error("Could not sign out. Please try again.");
    } finally {
      setIsSigningOut(false);
    }
  };

  const mobileLinks: { label: string; href: string; icon: LucideIcon }[] = [
    { label: "Home", href: "/", icon: Home },
    { label: "Movies", href: "/movies", icon: Film },
    { label: "Series", href: "/series", icon: Tv },
    { label: "Actors", href: "/actors", icon: UsersRound },
    { label: "Genres", href: "/genres", icon: Grid3X3 },
    { label: "Time-Based", href: "/time-based", icon: CalendarRange },
  ];

  return (
    <>
      <header className={`site-header fixed left-0 right-0 top-0 z-30 mx-auto flex w-full items-center justify-between px-4 py-5 md:px-10 ${isIsland ? "is-island" : ""}`}>
        <Link className="header-brand" href="/" aria-label="JokaFlix home">
          <div className="seasonal-brand-mark"><BrandMark className="header-brand-mark" size={50} priority />{seasonalMark && (seasonalMark === "christmas" ? <svg aria-hidden="true" className="seasonal-mark-accent seasonal-santa-hat" viewBox="0 0 32 26"><path d="M5 20C8 9 15 3 23 2c-1 7 1 12 5 17l-23 1Z" fill="#e50914" stroke="#fff" strokeWidth="1.7" strokeLinejoin="round"/><path d="M4 19c6 2 15 2 24-.5l1 3c-7 3-17 3-25 .2l0-2.7Z" fill="#fff"/><circle cx="24" cy="3" r="2.7" fill="#fff"/></svg> : <span aria-hidden="true" className={`seasonal-mark-accent ${seasonalMark === "🇹🇿" ? "is-flag" : ""}`}>{seasonalMark}</span>)}</div>
          <span>JokaFlix</span>
        </Link>
        <nav className="header-primary-nav hidden items-center rounded-full border border-[var(--app-border)] bg-[var(--app-panel)] p-1 text-xs font-semibold text-[var(--app-muted)] shadow-2xl shadow-black/10 backdrop-blur-xl lg:flex">
          {[
            ["Home", "/"],
            ["Movies", "/movies"],
            ["Series", "/series"],
            ["Actors", "/actors"],
            ["Genres", "/genres"],
            ["Time-Based", "/time-based"],
          ].map(([label, href]) => (
            <Link
              className={`header-primary-link rounded-full px-5 py-2 transition hover:text-[#e50914] ${
                isNavActive(href) ? "bg-gradient-to-r from-[#b20710] to-[#e50914] text-white" : ""
              }`}
              aria-current={isNavActive(href) ? "page" : undefined}
              href={href}
              key={label}
            >
              {label}
            </Link>
          ))}
        </nav>
        <div className="header-actions flex items-center gap-2">
          <HolidayCountdown />
          <Button variant="ghost" size="icon" onClick={handleSearch} className="header-icon-button" aria-label="Search" title="Search">
            <Search />
          </Button>
          <ThemeToggle />
          <Button asChild variant="ghost" className="header-watchlist-button hidden xl:inline-flex">
            <Link href={session.data?.user ? "/profile" : `/signin?next=${encodeURIComponent(pathname)}`}>
              <Bookmark /> My List
            </Link>
          </Button>
          {session.data?.user ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="header-avatar-button is-authenticated" aria-label="Account menu" title="Account menu">
                  {profile?.avatar_url ? <img src={profile.avatar_url} alt="" /> : <span>{initials}</span>}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" sideOffset={10} className="header-account-menu">
                <DropdownMenuLabel className="header-account-label">
                  <span className="block">{displayName}</span>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link href="/profile"><Settings /> Settings</Link>
                </DropdownMenuItem>
                <DropdownMenuItem disabled={isSigningOut} onSelect={() => void handleSignOut()}>
                  {isSigningOut ? <DashRing className="button-dash-ring" /> : <LogOut />} Log out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <Button variant="ghost" size="icon" onClick={openAccount} className="header-avatar-button" aria-label="Sign in" title="Sign in">
              <User />
            </Button>
          )}
          <Button
            variant="ghost"
            size="icon"
            className="header-icon-button header-qr-button hidden xl:grid"
            onClick={() => setQROpen(true)}
            aria-label="Share QR"
            title="Share JokaFlix"
          >
            <QrCode />
          </Button>
          {/* <Button variant="ghost" size="icon" onClick={onWatchlist} aria-label="Watchlist">
            <svg xmlns="http://www.w3.org/2000/svg" fill="red" viewBox="0 0 24 24" strokeWidth={1.5} stroke="red" className="w-7 h-7">
              <path strokeLinecap="round" strokeLinejoin="round" d="M17.593 3.322c1.1.128 1.907 1.077 1.907 2.185V21L12 17.25 4.5 21V5.507c0-1.108.806-2.057 1.907-2.185a48.507 48.507 0 0 1 11.186 0Z" />
            </svg>
          </Button> */}
        </div>
      </header>
      <Dialog open={qrOpen} onOpenChange={setQROpen}>
        <DialogContent className="flex flex-col items-center justify-center gap-4 rounded-lg border-[var(--app-border)] bg-[var(--app-panel-strong)] p-8">
          <Image src="/illustrations/modal-share.jpg" alt="Friends sharing a film together" className="modal-illustration modal-illustration-share" width={960} height={540} quality={75} />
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
              aria-current={isNavActive(href) ? "page" : undefined}
              href={href}
              key={label}
              onClick={handleMobileNavFeedback}
            >
              <NavIcon className="h-5 w-5" />
              <span>{label === "Time-Based" ? "Time" : label}</span>
            </Link>
          );
        })}
      </nav>
    </>
  );
}
