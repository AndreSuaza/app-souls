"use client";

import type { ReactNode } from "react";

interface Props {
  label: string;
  value: ReactNode;
}

export function CardDetailStatCard({ label, value }: Props) {
  return (
    <div className="rounded-2xl bg-six-ink/5 px-4 py-3">
      <p className="font-label text-[11px] text-six-mut">{label}</p>
      <p className="mt-0.5 text-lg font-extrabold leading-tight tracking-[-0.03em] text-six-ink">
        {value}
      </p>
    </div>
  );
}
