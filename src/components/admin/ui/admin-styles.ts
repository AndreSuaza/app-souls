// Clases compartidas del panel: superficies con borde fino sobre el fondo,
// sin sombra, igual que el shell.
export const adminBorderClass =
  "border-slate-200 dark:border-tournament-dark-border";

export const adminCardClass = `rounded-2xl border ${adminBorderClass} bg-six-surface`;

export const adminEyebrowClass =
  "font-label text-[11px] uppercase tracking-[0.08em] text-six-mut";

export const adminFieldClass =
  "h-9 w-full rounded-lg border border-slate-300 bg-six-surface px-2.5 text-sm font-medium text-six-ink outline-none transition focus-visible:border-six-vio focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-six-vio/30 dark:border-tournament-dark-border dark:bg-white/5 dark:[color-scheme:dark]";

export const adminGhostButtonClass =
  "inline-flex h-9 items-center justify-center gap-1.5 rounded-lg px-2.5 text-sm font-semibold text-six-ink transition-colors hover:bg-six-ink/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-six-vio";
