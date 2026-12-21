import clsx from "clsx";
import type { ReactNode } from "react";

type Tone = "yellow" | "pulse" | "night";

export type ProfileStat = {
  label: string;
  value: ReactNode;
  hint: string;
  icon: ReactNode;
  tone: Tone;
};

type Props = {
  stats: ProfileStat[];
};

const toneClassName: Record<Tone, string> = {
  yellow: "bg-six-yel text-six-night",
  pulse: "bg-six-pulse text-white",
  night: "bg-six-night text-white dark:ring-1 dark:ring-white/20",
};

// Marcador del perfil: las cifras van juntas en una sola franja, cada una
// con su icono de color, para que se lean de un vistazo sin ocupar la pantalla.
export const ProfileStatCard = ({ stats }: Props) => (
  <section className="grid grid-cols-1 divide-y divide-six-ink/10 rounded-2xl bg-six-surface shadow-six-soft sm:grid-cols-3 sm:divide-x sm:divide-y-0">
    {stats.map((stat) => (
      <div key={stat.label} className="flex items-center gap-4 px-5 py-4 sm:px-6 sm:py-5">
        <span
          aria-hidden="true"
          className={clsx(
            "flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-2xl",
            toneClassName[stat.tone],
          )}
        >
          {stat.icon}
        </span>
        <div className="min-w-0">
          <p className="text-sm font-semibold text-six-mut">{stat.label}</p>
          <p className="text-3xl font-extrabold leading-tight tracking-[-0.04em] text-six-ink">
            {stat.value}
          </p>
          <p className="truncate text-xs text-six-mut">{stat.hint}</p>
        </div>
      </div>
    ))}
  </section>
);
