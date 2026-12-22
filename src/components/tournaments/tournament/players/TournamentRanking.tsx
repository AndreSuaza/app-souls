"use client";

import { useMemo } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { useTournamentStore } from "@/store";
import { TournamentPlayerInterface } from "@/interfaces";
import { PaginationLine } from "@/components/ui";
import { RankingDesktopTable } from "./RankingDesktopTable";
import { RankingMobileList } from "./RankingMobileList";
import { getTopCutPvByPlayerId, isTopCutTournamentType } from "@/logic";
import { sortPlayersByRanking } from "@/utils/ranking";

const PAGE_SIZE = 8;

export const TournamentRanking = () => {
  const players = useTournamentStore((state) => state.players);
  const tournament = useTournamentStore((state) => state.tournament);
  const rounds = useTournamentStore((state) => state.rounds);
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const isFinished = tournament?.status === "finished";
  const canShowDeckLink = tournament?.status === "finished";
  const topCutPvByPlayerId = useMemo(() => {
    if (
      tournament?.status !== "finished" ||
      !isTopCutTournamentType(tournament.typeTournamentName)
    ) {
      return undefined;
    }

    try {
      return getTopCutPvByPlayerId(rounds);
    } catch {
      return undefined;
    }
  }, [rounds, tournament?.status, tournament?.typeTournamentName]);

  const pageParam = Number(searchParams.get("page") ?? 1);
  const currentPage = isNaN(pageParam) || pageParam < 1 ? 1 : pageParam;

  // Ordena los jugadores
  const sortedPlayers = useMemo<TournamentPlayerInterface[]>(() => {
    return sortPlayersByRanking(players);
  }, [players]);

  const totalPages = Math.max(1, Math.ceil(sortedPlayers.length / PAGE_SIZE));

  // Aplica paginacion al ranking ordenado
  const paginatedPlayers = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE;
    return sortedPlayers.slice(start, start + PAGE_SIZE);
  }, [sortedPlayers, currentPage]);

  if (players.length === 0) {
    return (
      <div className="flex w-full items-center justify-center rounded-xl border border-dashed border-slate-200 bg-six-surface p-6 text-six-mut dark:border-tournament-dark-border">
        No hay jugadores aún
      </div>
    );
  }

  return (
    <div className="w-full rounded-xl border border-slate-200 bg-six-surface p-4 dark:border-tournament-dark-border">
      <h2 className="mb-4 text-left text-lg font-bold text-six-ink">
        Clasificación general
      </h2>

      <RankingDesktopTable
        players={paginatedPlayers}
        rounds={rounds}
        currentPage={currentPage}
        pageSize={PAGE_SIZE}
        showPodium={isFinished}
        showDeckLink={canShowDeckLink}
        topCutPvByPlayerId={topCutPvByPlayerId}
        classNames={{
          headerRow:
            "text-xs uppercase tracking-wide text-six-mut border-b border-slate-200 dark:border-tournament-dark-border",
          row: "border-b border-slate-200 dark:border-tournament-dark-border last:border-none",
          cell: "text-six-ink",
        }}
      />

      <RankingMobileList
        players={paginatedPlayers}
        rounds={rounds}
        currentPage={currentPage}
        pageSize={PAGE_SIZE}
        showPodium={isFinished}
        showDeckLink={canShowDeckLink}
        topCutPvByPlayerId={topCutPvByPlayerId}
        classNames={{
          card: "rounded-xl border border-slate-200 bg-six-surface p-3 dark:border-tournament-dark-border",
          meta: "text-right text-sm text-six-ink",
          metaSecondary: "text-six-mut",
        }}
      />

      <PaginationLine
        totalPages={totalPages}
        currentPage={currentPage}
        pathname={pathname}
        searchParams={searchParams}
      />
    </div>
  );
};
