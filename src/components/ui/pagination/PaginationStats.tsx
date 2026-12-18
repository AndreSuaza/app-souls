"use client";

import clsx from "clsx";

interface Props {
  rangeText: string;
  entityLabel: string;
  className?: string;
  isLoading?: boolean;
  loadingText?: string;
}

export function PaginationStats({ rangeText, entityLabel, className }: Props) {
  return (
    <div
      className={clsx(
        "whitespace-nowrap text-xs text-six-mut md:text-sm",
        className,
      )}
    >
      Mostrando{" "}
      <span className="font-semibold text-six-ink">
        {rangeText}
      </span>{" "}
      {entityLabel}:
    </div>
  );
}
