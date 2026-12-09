"use client";

import * as React from "react";
import { FlipClockValue } from "./FlipClockValue";
import Link from "next/link";
import Image from "next/image";
import { Bell, CalendarDays, Ghost, Heart, MoonStar, PartyPopper, Tag, TreePine, type LucideIcon } from "lucide-react";
import { Button } from "../ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "../ui/dialog";

type Holiday = { name: string; date: Date; palette: string; note: string; icon: LucideIcon };

function nextHoliday(now: Date): Holiday {
  const year = now.getFullYear();
  const blackFriday = (candidateYear: number) => {
    const date = new Date(candidateYear, 10, 30);
    date.setDate(date.getDate() - ((date.getDay() + 2) % 7));
    return date;
  };
  const candidates: Holiday[] = [
    { name: "New Year’s Day", date: new Date(year, 0, 1), palette: "new-year", note: "A fresh year, a fresh watchlist.", icon: CalendarDays },
    { name: "Valentine’s Day", date: new Date(year, 1, 14), palette: "valentine", note: "Set the mood with a story worth sharing.", icon: Heart },
    { name: "Halloween", date: new Date(year, 9, 31), palette: "halloween", note: "Find your next deliciously spooky watch.", icon: Ghost },
    { name: "Black Friday", date: blackFriday(year), palette: "black-friday", note: "A big-screen weekend is on the way.", icon: Tag },
    { name: "Christmas Day", date: new Date(year, 11, 25), palette: "christmas", note: "Make room for a little holiday movie magic.", icon: TreePine },
    { name: "Thanksgiving", date: (() => { const d = new Date(year, 10, 1); d.setDate(1 + ((4 - d.getDay() + 7) % 7) + 21); return d; })(), palette: "thanksgiving", note: "Gather around a story everyone can enjoy.", icon: PartyPopper },
  ];
  const islamicCalendar = new Intl.DateTimeFormat("en-u-ca-islamic-umalqura", { month: "numeric", day: "numeric" });
  for (let offset = 0; offset < 370; offset += 1) {
    const date = new Date(year, now.getMonth(), now.getDate() + offset);
    const parts = Object.fromEntries(islamicCalendar.formatToParts(date).map((part) => [part.type, part.value]));
    if (parts.month === "10" && parts.day === "1") candidates.push({ name: "Eid al-Fitr", date, palette: "eid", note: "Celebrate with a story to share.", icon: MoonStar });
    if (parts.month === "12" && parts.day === "10") candidates.push({ name: "Eid al-Adha", date, palette: "eid", note: "A day for celebration and good company.", icon: MoonStar });
  }
  const upcoming = candidates.filter((holiday) => holiday.date.getTime() >= new Date(year, now.getMonth(), now.getDate()).getTime());
  if (!upcoming.length) {
    return { ...candidates[0], date: new Date(year + 1, 0, 1) };
  }
  return upcoming.sort((a, b) => a.date.getTime() - b.date.getTime())[0];
}

export function upcomingHolidayPalette(now: Date) { return nextHoliday(now).palette; }

function holidayGreeting(holiday: Holiday) {
  if (holiday.palette === "christmas") return { title: "Merry Christmas!", note: "May good company, a little wonder, and a story worth sharing find their way into your day. We’ve picked a cozy watch for the occasion." };
  if (holiday.palette === "eid") return { title: `Eid Mubarak!`, note: "Wishing you a day filled with warmth, generosity, and the people who make every story brighter. Find a film to enjoy together." };
  if (holiday.palette === "new-year") return { title: "Here’s to a bright new year!", note: "May the year ahead bring fresh beginnings, good company, and stories that stay with you. Choose a first watch for the year." };
  if (holiday.palette === "valentine") return { title: "Happy Valentine’s Day!", note: "Here’s to the people who make every moment a little more meaningful—and the stories you’ll love sharing." };
  if (holiday.palette === "halloween") return { title: "Happy Halloween!", note: "Bring just the right amount of mystery, mischief, and movie magic to your day. Pick a story for the occasion." };
  if (holiday.palette === "black-friday") return { title: "Happy Black Friday!", note: "Make a little room for a big-screen favorite and some well-earned downtime." };
  if (holiday.palette === "thanksgiving") return { title: "Happy Thanksgiving!", note: "May your table be full, your company be good, and your next watch bring everyone together." };
  return { title: `Happy ${holiday.name}!`, note: "Wishing you a beautiful day with the people and stories you love." };
}

function holidayConfetti(palette: string) {
  const colors: Record<string, string[]> = {
    christmas: ["#ef1725", "#f6ca72", "#f5f2e9", "#2caa69"],
    eid: ["#ef1725", "#e4c878", "#f5f2e9", "#6eae91"],
    "new-year": ["#ef1725", "#f6ca72", "#ffffff", "#8ba8ff"],
    valentine: ["#ef1725", "#f6a9bb", "#f5f2e9", "#d8a8ff"],
    halloween: ["#ef1725", "#f08b35", "#f6ca72", "#8f72c9"],
    "black-friday": ["#ef1725", "#f6ca72", "#ffffff", "#9e9e9e"],
    thanksgiving: ["#ef1725", "#e89a4a", "#f6ca72", "#f5f2e9"],
  };
  const paletteColors = colors[palette] || colors["new-year"];
  return Array.from({ length: 34 }, (_, index) => ({
    id: index,
    color: paletteColors[index % paletteColors.length],
    left: `${(index * 37 + 9) % 100}%`,
    delay: `${(index % 9) * -0.42}s`,
    duration: `${3.8 + (index % 6) * 0.45}s`,
    rotate: `${(index * 53) % 360}deg`,
  }));
}

export default function HolidayCountdown() {
  const [open, setOpen] = React.useState(false);
  const [unread, setUnread] = React.useState(false);
  const [now, setNow] = React.useState(() => new Date());
  React.useEffect(() => {
    const tick = () => setNow(new Date());
    tick();
    const timer = window.setInterval(tick, 1_000);
    return () => window.clearInterval(timer);
  }, []);
  const dayKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  React.useEffect(() => { setUnread(localStorage.getItem("jf-holiday-notification-read") !== dayKey); }, [dayKey]);
  const holiday = React.useMemo(() => nextHoliday(new Date(`${dayKey}T12:00:00`)), [dayKey]);
  const celebratingToday = holiday.date.getFullYear() === now.getFullYear() && holiday.date.getMonth() === now.getMonth() && holiday.date.getDate() === now.getDate();
  const days = Math.max(0, Math.ceil((holiday.date.getTime() - now.getTime()) / 86_400_000));
  const secondsLeft = Math.max(0, Math.floor((holiday.date.getTime() - now.getTime()) / 1_000));
  const countdown = [
    { value: Math.floor(secondsLeft / 86_400), label: "Days" },
    { value: Math.floor((secondsLeft % 86_400) / 3_600), label: "Hours" },
    { value: Math.floor((secondsLeft % 3_600) / 60), label: "Minutes" },
    { value: secondsLeft % 60, label: "Seconds" },
  ];
  const greeting = holidayGreeting(holiday);
  const confetti = React.useMemo(() => holidayConfetti(holiday.palette), [holiday.palette]);
  return (
    <>
    <button className="holiday-nav-trigger" type="button" onClick={() => { setOpen(true); setUnread(false); localStorage.setItem("jf-holiday-notification-read", dayKey); }} aria-label="Open notifications" title="Notifications">
      <Bell aria-hidden="true" />
      {unread && <span className="holiday-nav-unread-dot" aria-label="Unread notification" />}
    </button>
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="holiday-dialog" showCloseButton={false}>
        {celebratingToday && <div className="holiday-confetti" aria-hidden="true">{confetti.map((piece) => <i key={piece.id} style={{ "--confetti-x": piece.left, "--confetti-delay": piece.delay, "--confetti-duration": piece.duration, "--confetti-color": piece.color, "--confetti-rotate": piece.rotate } as React.CSSProperties} />)}</div>}
        <Image src="/illustrations/holiday-watch-party.jpg" alt="Friends and family watching a movie together" className="modal-illustration holiday-modal-illustration" width={960} height={540} quality={75} />
        <p className="section-kicker">{celebratingToday ? "A little something for today" : "Save the date"}</p>
        <DialogTitle>{celebratingToday ? greeting.title : `${holiday.name} is getting closer`}</DialogTitle>
        <DialogDescription>{celebratingToday ? greeting.note : `${holiday.note} We’ll have a hand-picked watch ready for the occasion.`}</DialogDescription>
        {!celebratingToday && <div className="holiday-dialog-countdown" role="timer" aria-label={`${holiday.name} in ${countdown.map(({ value, label }) => `${value} ${label.toLowerCase()}`).join(", ")}`}>
          {countdown.map(({ value, label }) => <div key={label}><strong><FlipClockValue value={value} /></strong><span>{label}</span></div>)}
        </div>}
        <Button asChild className="auth-primary-button"><Link href="/movies" onClick={() => setOpen(false)}>{celebratingToday ? "Choose a holiday story" : "Find a movie"}</Link></Button>
      </DialogContent>
    </Dialog>
    </>
  );
}
