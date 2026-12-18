"use client";

import type { ReactElement, ReactNode } from "react";
import clsx from "clsx";

export type ProfileTab = "tournament" | "history" | "decks" | "selected";

export type ProfileTabItem = {
  id: ProfileTab;
  label: string;
  icon: ReactElement;
  content: ReactNode;
  hidden?: boolean;
};

type Props = {
  active: ProfileTab;
  onChange: (tab: ProfileTab) => void;
  tabs: ProfileTabItem[];
  rightSlot?: ReactNode;
};

export const ProfileSectionsTabs = ({
  active,
  onChange,
  tabs,
  rightSlot,
}: Props) => {
  const visibleTabs = tabs.filter((tab) => !tab.hidden);
  const activeTab =
    visibleTabs.find((tab) => tab.id === active) ?? visibleTabs[0];

  if (!activeTab) return null;

  return (
    <div id="perfil-tabs" className="space-y-4">
      <div className="flex flex-wrap items-center gap-2 border-b border-six-ink/10 pb-2">
        {visibleTabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => onChange(tab.id)}
            className={clsx(
              "inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-semibold transition",
              activeTab.id === tab.id
                ? "border-six-vio/40 bg-six-vio/10 text-six-mag shadow-six-soft"
                : "border-transparent bg-six-paper text-six-mut hover:border-six-vio/40 hover:text-six-mag",
            )}
          >
            {tab.icon}
            <span>{tab.label}</span>
          </button>
        ))}
        {rightSlot && (
          <div className="order-first mb-2 flex w-full items-center justify-start sm:order-none sm:mb-0 sm:ml-auto sm:w-auto sm:justify-end">
            {rightSlot}
          </div>
        )}
      </div>

      <div className="rounded-2xl border border-six-ink/10 bg-six-surface p-6">
        {activeTab.content}
      </div>
    </div>
  );
};
