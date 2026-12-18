"use client";

import { type MouseEventHandler, type ReactNode } from "react";
import clsx from "clsx";

export interface FilterOptionProps {
  label: string;
  active?: boolean;
  onClick?: MouseEventHandler<HTMLButtonElement>;
  children?: ReactNode;
}

export function FilterOption({
  label,
  active = false,
  onClick,
}: FilterOptionProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={clsx(
        "text-xs sm:text-sm font-medium transition rounded-2xl px-3 py-1 border flex items-center gap-1 min-w-[90px] justify-center overflow-hidden",
        active
          ? "bg-six-vio text-white border-transparent shadow-lg"
          : "bg-six-surface text-six-ink border-six-ink/10 hover:border-six-vio",
      )}
    >
      <span className="truncate">{label}</span>
    </button>
  );
}
