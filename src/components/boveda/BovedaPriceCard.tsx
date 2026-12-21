"use client";

interface Props {
  priceLabel: string;
  priceValue: string;
}

export function BovedaPriceCard({ priceLabel, priceValue }: Props) {
  return (
    <div className="rounded-2xl border border-six-ink/10 bg-six-surface p-5 shadow-six-soft">
      <p className="font-label text-[11px] text-six-mut">
        {priceLabel}
      </p>
      <p className="mt-3 text-4xl font-extrabold text-emerald-600 dark:text-six-grn">
        {priceValue}
      </p>
    </div>
  );
}
