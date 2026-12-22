import type { ReactNode } from "react";

export const MediaTabPanel = ({ children }: { children: ReactNode }) => (
  <section className="space-y-5 rounded-b-2xl border border-slate-200 border-t-0 bg-six-surface p-6 dark:border-tournament-dark-border">{children}</section>
);
