"use client";

import { useEffect, useState } from "react";
import clsx from "clsx";
import type { IconType } from "react-icons";
import {
  IoDesktopOutline,
  IoMoonOutline,
  IoSunnyOutline,
} from "react-icons/io5";

export type ThemeMode = "light" | "dark" | "system";

export const THEME_STORAGE_KEY = "souls-theme-mode";

const modeOrder: ThemeMode[] = ["light", "dark", "system"];

export const themeModeConfig: Record<ThemeMode, { label: string; Icon: IconType }> = {
  light: { label: "Claro", Icon: IoSunnyOutline },
  dark: { label: "Oscuro", Icon: IoMoonOutline },
  system: { label: "Sistema", Icon: IoDesktopOutline },
};

export const applyThemeMode = (mode: ThemeMode) => {
  const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  const shouldUseDark = mode === "dark" || (mode === "system" && prefersDark);

  document.documentElement.classList.toggle("dark", shouldUseDark);
  document.documentElement.dataset.themeMode = mode;
};

export const ThemeModeToggle = () => {
  const [mode, setMode] = useState<ThemeMode>("system");

  useEffect(() => {
    const storedMode = window.localStorage.getItem(THEME_STORAGE_KEY);
    const nextMode =
      storedMode === "light" || storedMode === "dark" || storedMode === "system"
        ? storedMode
        : "system";

    setMode(nextMode);
    applyThemeMode(nextMode);

    const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
    const handleSystemChange = () => {
      const currentMode = window.localStorage.getItem(THEME_STORAGE_KEY);
      if (!currentMode || currentMode === "system") applyThemeMode("system");
    };

    mediaQuery.addEventListener("change", handleSystemChange);
    return () => mediaQuery.removeEventListener("change", handleSystemChange);
  }, []);

  const selectMode = (nextMode: ThemeMode) => {
    setMode(nextMode);
    window.localStorage.setItem(THEME_STORAGE_KEY, nextMode);
    applyThemeMode(nextMode);
  };

  const cycleMode = () => {
    const currentIndex = modeOrder.indexOf(mode);
    const nextMode = modeOrder[(currentIndex + 1) % modeOrder.length];
    selectMode(nextMode);
  };

  const CurrentIcon = themeModeConfig[mode].Icon;

  return (
    <button
      type="button"
      onClick={cycleMode}
      title={`Tema actual: ${themeModeConfig[mode].label}`}
      className={clsx(
        "inline-flex h-10 w-fit items-center gap-2 rounded-full bg-six-surface px-4 font-display text-sm font-bold tracking-tight text-six-ink ring-1 ring-six-ink/15 transition",
        "hover:ring-six-ink/40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-six-vio",
      )}
    >
      <CurrentIcon className="h-4 w-4" />
      <span>{themeModeConfig[mode].label}</span>
    </button>
  );
};
