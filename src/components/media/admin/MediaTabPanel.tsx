import type { ReactNode } from "react";

export const MediaTabPanel = ({ children }: { children: ReactNode }) => (
  <section className="space-y-5 rounded-b-2xl border border-tournament-dark-accent border-t-0 bg-white p-6 shadow-sm dark:border-tournament-dark-border dark:bg-tournament-dark-surface">{children}</section>
);
