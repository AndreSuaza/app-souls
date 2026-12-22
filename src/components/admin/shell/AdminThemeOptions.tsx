"use client";

import { useEffect, useState } from "react";
import {
  applyThemeMode,
  THEME_STORAGE_KEY,
  themeModeConfig,
  type ThemeMode,
} from "@/components/ui/theme/ThemeModeToggle";

const MODES: ThemeMode[] = ["light", "dark", "system"];

// Un solo botón para el menú de cuenta: cada clic pasa al siguiente tema,
// igual que el del pie del sitio público.
export const AdminThemeOptions = () => {
  const [mode, setMode] = useState<ThemeMode>("system");

  useEffect(() => {
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (stored === "light" || stored === "dark" || stored === "system") {
      setMode(stored);
    }
  }, []);

  const cycleMode = () => {
    const nextMode = MODES[(MODES.indexOf(mode) + 1) % MODES.length];
    setMode(nextMode);
    window.localStorage.setItem(THEME_STORAGE_KEY, nextMode);
    applyThemeMode(nextMode);
  };

  const { label, Icon } = themeModeConfig[mode];

  return (
    <button
      type="button"
      onClick={cycleMode}
      title="Cambiar tema"
      className="flex min-h-11 w-full items-center gap-2.5 rounded-xl px-3 text-left text-sm font-semibold tracking-tight transition-colors hover:bg-six-ink/10 focus-visible:bg-six-ink/10 focus-visible:outline-none"
    >
      <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
      <span className="flex-1">Tema</span>
      <span className="text-six-mut" aria-live="polite">
        {label}
      </span>
    </button>
  );
};
