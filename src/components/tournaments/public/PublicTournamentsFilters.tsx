"use client";

import type { ReactNode } from "react";
import clsx from "clsx";

type FilterKey = "all" | "in_progress" | "pending" | "finished";

type FilterOption = {
  value: FilterKey;
  label: string;
};

type Props = {
  filters: FilterOption[];
  activeFilter: FilterKey;
  onChange: (value: FilterKey) => void;
  leading?: ReactNode;
};

export function PublicTournamentsFilters({
  filters,
  activeFilter,
  onChange,
  leading,
}: Props) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      {leading}
      {filters.map((filter) => {
        const isActive = activeFilter === filter.value;
        return (
          <button
            key={filter.value}
            type="button"
            onClick={() => onChange(filter.value)}
            className={clsx(
              "flex h-10 items-center justify-center rounded-full px-4 text-sm font-bold tracking-tight transition-colors",
              isActive
                ? "bg-six-ink text-six-paper"
                : "bg-six-surface text-six-ink ring-1 ring-six-ink/15 hover:ring-six-ink/40"
            )}
          >
            {filter.label}
          </button>
        );
      })}
    </div>
  );
}
