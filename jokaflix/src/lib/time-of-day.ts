import * as React from "react";

export type Daypart = "early" | "morning" | "afternoon" | "evening" | "night";

export function getDaypart(hour: number): Daypart {
  if (hour < 5) return "early";
  if (hour < 12) return "morning";
  if (hour < 17) return "afternoon";
  if (hour < 21) return "evening";
  return "night";
}

export function useLocalDaypart() {
  const [daypart, setDaypart] = React.useState<Daypart | null>(null);

  React.useEffect(() => {
    const update = () => setDaypart(getDaypart(new Date().getHours()));
    update();
    const timer = window.setInterval(update, 60_000);
    return () => window.clearInterval(timer);
  }, []);

  return daypart;
}

export const timeBasedCopy = {
  early: {
    watchPrompt: "What are we watching in the quiet hours?",
    picksDescription: "Find a story for a slower start or a late watch.",
    authWelcome: "A good story for the quiet hours.",
    discoverLabel: "Quiet-hours picks",
    discoverCopy: "Stories worth staying up for, plus what is streaming now.",
  },
  morning: {
    watchPrompt: "What are we watching this morning?",
    picksDescription: "Fresh picks for your morning watch or series break.",
    authWelcome: "Your next story starts today.",
    discoverLabel: "Start with a story",
    discoverCopy: "Popular releases and what is streaming now.",
  },
  afternoon: {
    watchPrompt: "What are we watching this afternoon?",
    picksDescription: "Take a break with a good film or start a new series.",
    authWelcome: "Take a moment for a good story.",
    discoverLabel: "Afternoon picks",
    discoverCopy: "Popular films and shows for your next break.",
  },
  evening: {
    watchPrompt: "What are we watching this evening?",
    picksDescription: "Settle in with a film or start your next series.",
    authWelcome: "Settle in for your next story.",
    discoverLabel: "Evening picks",
    discoverCopy: "Find a film or show to enjoy as the day winds down.",
  },
  night: {
    watchPrompt: "What are we watching tonight?",
    picksDescription: "Fresh picks for a late watch or a series to get into.",
    authWelcome: "Welcome back to movie night.",
    discoverLabel: "Movie night",
    discoverCopy: "Popular releases and what is streaming now.",
  },
} satisfies Record<Daypart, { watchPrompt: string; picksDescription: string; authWelcome: string; discoverLabel: string; discoverCopy: string }>;
