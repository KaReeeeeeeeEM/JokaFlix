"use client";

import * as React from "react";
import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";

import { Button } from "../../ui/button";

export function ThemeToggle() {
  const { setTheme } = useTheme();
  const [isDark, setIsDark] = React.useState(true);
  const [isReady, setIsReady] = React.useState(false);

  React.useEffect(() => {
    const syncTheme = () => {
      setIsDark(document.documentElement.classList.contains("dark"));
      setIsReady(true);
    };

    syncTheme();
    const observer = new MutationObserver(syncTheme);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });

    return () => observer.disconnect();
  }, []);

  const toggleTheme = () => {
    const nextTheme = document.documentElement.classList.contains("dark") ? "light" : "dark";
    setTheme(nextTheme);
    setIsDark(nextTheme === "dark");
    setIsReady(true);
  };
  const label = isReady ? `Switch to ${isDark ? "light" : "dark"} theme` : "Toggle color theme";

  return (
    <Button
      variant="ghost"
      size="icon"
      className="header-theme-button h-10 w-10 text-[#e50914] hover:text-[#e50914]"
      aria-label={label}
      title={label}
      onClick={toggleTheme}
    >
      <Sun className="h-[1.1rem] w-[1.1rem] scale-100 rotate-0 transition-all dark:scale-0 dark:-rotate-90" />
      <Moon className="absolute h-[1.1rem] w-[1.1rem] scale-0 rotate-90 transition-all dark:scale-100 dark:rotate-0" />
    </Button>
  );
}
