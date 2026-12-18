"use client";

import Link from "next/link";
import clsx from "clsx";
import { IoArrowForward, IoLocationOutline } from "react-icons/io5";

type TournamentStatus = "pending" | "in_progress" | "finished" | "cancelled";

type Props = {
  tournament: {
    id: string;
    title: string;
    date: string;
    status: TournamentStatus;
    storeName?: string | null;
  };
};

const statusConfig: Record<
  TournamentStatus,
  { label: string; className: string; dateClassName: string }
> = {
  in_progress: {
    label: "En curso",
    className: "bg-six-mag text-white",
    dateClassName: "bg-six-pulse text-white",
  },
  pending: {
    label: "Programado",
    className: "bg-six-yel text-six-night",
    dateClassName: "bg-six-night text-white",
  },
  finished: {
    label: "Finalizado",
    className: "bg-six-ink/10 text-six-mut",
    dateClassName: "bg-six-ink/10 text-six-ink",
  },
  cancelled: {
    label: "Cancelado",
    className: "bg-six-ink/10 text-six-mut line-through",
    dateClassName: "bg-six-ink/10 text-six-mut",
  },
};

const MONTHS = [
  "ene", "feb", "mar", "abr", "may", "jun",
  "jul", "ago", "sept", "oct", "nov", "dic",
];

// Formato manual: toLocale* difiere entre Node y el navegador y rompe la hidratación.
const getDateParts = (value: string) => {
  const date = new Date(value);
  const hours = date.getHours();
  return {
    day: String(date.getDate()).padStart(2, "0"),
    month: MONTHS[date.getMonth()],
    year: date.getFullYear(),
    time: `${hours % 12 || 12}:${String(date.getMinutes()).padStart(2, "0")} ${hours < 12 ? "a. m." : "p. m."}`,
  };
};

// Tarjeta de torneo para los listados públicos: la fecha manda a la izquierda
// y toda la tarjeta es el enlace, igual en móvil y escritorio.
export function PublicTournamentCard({ tournament }: Props) {
  const status = statusConfig[tournament.status];
  const { day, month, year, time } = getDateParts(tournament.date);

  return (
    <Link
      href={`/torneos/${tournament.id}`}
      title={`Ver torneo ${tournament.title}`}
      className="group flex h-full items-center gap-4 rounded-3xl bg-six-surface p-3 pr-4 shadow-six-soft transition duration-200 hover:-translate-y-1 hover:shadow-six-pop focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-six-vio"
    >
      <span
        className={clsx(
          "flex h-[4.75rem] w-[4.75rem] shrink-0 flex-col items-center justify-center rounded-2xl",
          status.dateClassName,
        )}
      >
        <span className="text-3xl font-extrabold leading-none tracking-[-0.05em]">
          {day}
        </span>
        <span className="mt-1 font-label text-[11px] leading-none">
          {month} {year}
        </span>
      </span>

      <span className="flex min-w-0 flex-1 flex-col gap-1.5">
        <span className="line-clamp-2 text-lg font-extrabold leading-tight tracking-[-0.03em] text-six-ink">
          {tournament.title}
        </span>
        <span className="flex min-w-0 items-center gap-1 text-sm text-six-mut">
          <IoLocationOutline aria-hidden="true" className="shrink-0" />
          <span className="truncate">
            {tournament.storeName ?? "Sede por confirmar"}
          </span>
        </span>
        <span className="flex flex-wrap items-center gap-2">
          <span
            className={clsx(
              "rounded-full px-2.5 py-1 text-xs font-bold leading-none",
              status.className,
            )}
          >
            {status.label}
          </span>
          <span className="font-label text-[11px] text-six-mut">{time}</span>
        </span>
      </span>

      <span
        aria-hidden="true"
        className="hidden h-10 w-10 shrink-0 place-items-center rounded-full bg-six-ink/10 text-lg text-six-ink transition duration-200 group-hover:bg-six-yel group-hover:text-six-night sm:grid"
      >
        <IoArrowForward />
      </span>
    </Link>
  );
}
