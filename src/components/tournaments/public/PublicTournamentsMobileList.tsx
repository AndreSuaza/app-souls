"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import clsx from "clsx";
import { PublicTournamentsDateBadge } from "./PublicTournamentsDateBadge";

type TournamentStatus = "pending" | "in_progress" | "finished" | "cancelled";

type TournamentItem = {
  id: string;
  title: string;
  date: string;
  status: TournamentStatus;
  storeName?: string | null;
  playersCount?: number;
  tierName?: string | null;
};

type StatusConfig = Record<
  TournamentStatus,
  {
    label: string;
    className: string;
  }
>;

type Props = {
  tournaments: TournamentItem[];
  statusConfig: StatusConfig;
  showStoreColumn?: boolean;
  showPlayersColumn?: boolean;
  showActionColumn?: boolean;
  showTierColumn?: boolean;
  onSelect?: (tournament: TournamentItem) => void;
  actionLabel?: string;
  basePath?: string;
};

export function PublicTournamentsMobileList({
  tournaments,
  statusConfig,
  showStoreColumn = true,
  showPlayersColumn = false,
  showActionColumn = true,
  showTierColumn = false,
  onSelect,
  actionLabel = "Ver torneo",
  basePath = "/torneos",
}: Props) {
  const router = useRouter();

  return (
    <div className="space-y-3 md:hidden">
      {tournaments.map((tournament) => {
        const status = statusConfig[tournament.status];
        const tournamentUrl = `${basePath}/${tournament.id}`;
        const handleSelect = () => {
          if (onSelect) {
            onSelect(tournament);
            return;
          }
          router.push(tournamentUrl);
        };
        return (
          <div
            key={tournament.id}
            role="link"
            tabIndex={0}
            onClick={(event) => {
              const target = event.target as HTMLElement;
              // Evita abrir doble pestana cuando se hace clic en un enlace.
              if (target.closest("a")) return;
              handleSelect();
            }}
            onKeyDown={(event) => {
              if (event.key !== "Enter" && event.key !== " ") return;
              event.preventDefault();
              handleSelect();
            }}
            className="rounded-xl border border-six-ink/15 bg-six-surface p-4 shadow-six-soft"
          >
            <div className="flex items-start justify-between gap-3">
              <p className="min-w-0 flex-1 text-base font-semibold text-six-ink line-clamp-2">
                {tournament.title}
              </p>
              <span
                className={clsx(
                  "inline-flex shrink-0 items-center rounded-full px-2 py-1 text-xs font-semibold ring-1 ring-inset",
                  status.className
                )}
              >
                {status.label}
              </span>
            </div>

            {showStoreColumn && (
              <p className="mt-2 text-sm text-six-mut">
                Tienda: {tournament.storeName ?? "-"}
              </p>
            )}
            {showTierColumn && (
              <p className="mt-2 text-sm text-six-mut">
                Tipo: {tournament.tierName ?? "-"}
              </p>
            )}

            {showPlayersColumn && (
              <p className="mt-2 text-sm text-six-mut">
                Jugadores: {tournament.playersCount ?? "-"}
              </p>
            )}

            <div className="mt-3 flex items-center justify-between gap-3">
              <PublicTournamentsDateBadge value={tournament.date} />
              {showActionColumn && (
                <Link
                  href={tournamentUrl}
                  title={`Ver torneo ${tournament.title}`}
                  className="text-sm font-semibold text-six-mag hover:text-six-mag"
                >
                  {actionLabel}
                </Link>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
