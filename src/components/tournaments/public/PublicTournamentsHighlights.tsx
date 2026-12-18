"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import clsx from "clsx";
import { PaginationLine } from "@/components/ui/pagination/paginationLine";
import { SixSectionHeading } from "@/components/ui/six/SixSectionHeading";
import { PublicTournamentCard } from "./PublicTournamentCard";
import { getAvatarUrl } from "@/utils/avatar-image";

type TournamentStatus = "pending" | "in_progress" | "finished" | "cancelled";

type TournamentItem = {
  id: string;
  title: string;
  date: string;
  status: TournamentStatus;
  storeName?: string | null;
  tierName?: string | null;
};

type TopPlayer = {
  id: string;
  nickname: string;
  name: string;
  lastname: string;
  image: string;
  eloPoints: number;
  winrate: number;
};

type Props = {
  tierTournaments: TournamentItem[];
  topPlayers: TopPlayer[];
};

const PAGE_SIZE = 6;

export function PublicTournamentsHighlights({
  tierTournaments,
  topPlayers,
}: Props) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [currentPage, setCurrentPage] = useState(1);

  const totalPages = Math.max(1, Math.ceil(tierTournaments.length / PAGE_SIZE));
  const paginated = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE;
    return tierTournaments.slice(start, start + PAGE_SIZE);
  }, [tierTournaments, currentPage]);

  useEffect(() => {
    if (currentPage <= totalPages) return;
    setCurrentPage(totalPages);
  }, [currentPage, totalPages]);

  return (
    <section>
      <SixSectionHeading
        title="Torneos destacados"
        description="Nacionales, circuitos y los torneos que más puntos reparten."
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="flex flex-col gap-4 lg:col-span-2">
          {tierTournaments.length === 0 ? (
            <div className="grid flex-1 place-items-center rounded-3xl border border-dashed border-six-ink/15 bg-six-surface p-6 text-center text-sm text-six-mut">
              Todavía no hay torneos destacados.
            </div>
          ) : (
            <>
              <ul className="grid flex-1 auto-rows-fr gap-3 sm:grid-cols-2">
                {paginated.map((tournament) => (
                  <li key={tournament.id}>
                    <PublicTournamentCard tournament={tournament} />
                  </li>
                ))}
              </ul>
              {totalPages > 1 && (
                <PaginationLine
                  totalPages={totalPages}
                  currentPage={currentPage}
                  pathname={pathname}
                  searchParams={searchParams}
                  onPageChange={setCurrentPage}
                />
              )}
            </>
          )}
        </div>

        <div
          id="jugadores"
          className="relative isolate flex scroll-mt-24 flex-col overflow-hidden rounded-[2rem] bg-six-night p-5 text-white shadow-six-pop sm:p-6"
        >
          <span
            aria-hidden="true"
            className="absolute -right-16 -top-16 -z-10 h-56 w-56 rounded-full bg-six-mag/40 blur-3xl"
          />
          <div className="mb-4 flex items-end justify-between gap-3">
            <h3 className="text-3xl font-extrabold leading-none tracking-[-0.05em]">
              Top jugadores
            </h3>
            <Link
              href="/jugadores"
              title="Ver la clasificación completa"
              className="font-label text-xs text-six-yel underline decoration-2 underline-offset-4 transition-colors hover:text-white"
            >
              Ver ranking
            </Link>
          </div>

          <ol className="flex flex-1 flex-col justify-between gap-2">
            {topPlayers.map((player, index) => (
              <li key={player.id}>
                <Link
                  href={`/perfil/${encodeURIComponent(player.nickname)}`}
                  title={`Ver perfil de ${player.nickname}`}
                  className={clsx(
                    "flex items-center gap-3 rounded-2xl px-3 py-2.5 transition duration-200 hover:translate-x-1 focus-visible:outline focus-visible:outline-2 focus-visible:outline-six-yel",
                    index === 0
                      ? "bg-six-yel text-six-night"
                      : "bg-white/10 hover:bg-white/15",
                  )}
                >
                  <span className="w-7 shrink-0 text-center text-2xl font-extrabold tracking-[-0.05em]">
                    {index + 1}
                  </span>
                  <Image
                    src={getAvatarUrl(player.image)}
                    alt=""
                    width={44}
                    height={44}
                    className="h-11 w-11 shrink-0 rounded-full object-cover ring-2 ring-white/40"
                  />
                  <span className="min-w-0 flex-1 leading-tight">
                    <span className="block truncate text-base font-extrabold tracking-[-0.03em]">
                      {player.nickname}
                    </span>
                    <span
                      className={clsx(
                        "block truncate text-xs",
                        index === 0 ? "text-six-night/70" : "text-white/60",
                      )}
                    >
                      {player.winrate}% de victorias
                    </span>
                  </span>
                  <span className="shrink-0 text-right leading-none">
                    <span className="block text-xl font-extrabold tracking-[-0.04em]">
                      {player.eloPoints}
                    </span>
                    <span
                      className={clsx(
                        "font-label text-[11px]",
                        index === 0 ? "text-six-night/70" : "text-white/60",
                      )}
                    >
                      ELO
                    </span>
                  </span>
                </Link>
              </li>
            ))}

            {topPlayers.length === 0 && (
              <li className="py-6 text-center text-sm text-white/70">
                Aún no hay jugadores con ELO disponible.
              </li>
            )}
          </ol>
        </div>
      </div>
    </section>
  );
}
