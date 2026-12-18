"use client";

import { useEffect, useMemo, useState, type MouseEventHandler } from "react";
import clsx from "clsx";
import { usePathname, useSearchParams } from "next/navigation";
import { PaginationLine } from "@/components/ui/pagination/paginationLine";
import { RoundInterface, TournamentPlayerInterface } from "@/interfaces";
import { getTopCutPvByPlayerId, isTopCutTournamentType } from "@/logic";
import { sortPlayersByRanking } from "@/utils/ranking";
import {
  RankingDesktopTable,
  type RankingDesktopTableClassNames,
} from "../tournaments/tournament/players/RankingDesktopTable";
import {
  RankingMobileList,
  type RankingMobileListClassNames,
} from "../tournaments/tournament/players/RankingMobileList";

type TournamentStatus = "pending" | "in_progress" | "finished" | "cancelled";

export type TournamentRankingPanelClassNames = {
  container?: string;
  title?: string;
  pagination?: string;
  emptyState?: string;
};

type Props = {
  players: TournamentPlayerInterface[];
  rounds: RoundInterface[];
  status?: TournamentStatus;
  typeTournamentName?: string | null;
  showPodium?: boolean;
  title?: string;
  showTitle?: boolean;
  pageSize?: number;
  showDeckLink?: boolean;
  classNames?: TournamentRankingPanelClassNames;
  desktopClassNames?: RankingDesktopTableClassNames;
  mobileClassNames?: RankingMobileListClassNames;
};

const DEFAULT_PAGE_SIZE = 8;

export const TournamentRankingPanel = ({
  players,
  rounds,
  status,
  typeTournamentName,
  showPodium,
  showDeckLink,
  title = "Clasificación general",
  showTitle = true,
  pageSize = DEFAULT_PAGE_SIZE,
  classNames,
  desktopClassNames,
  mobileClassNames,
}: Props) => {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [currentPage, setCurrentPage] = useState(1);
  const shouldShowPodium =
    showPodium !== undefined ? showPodium : status === "finished";
  // Por privacidad competitiva, solo mostramos el icono de mazo al finalizar.
  const shouldShowDeckLink =
    showDeckLink !== undefined ? showDeckLink : status === "finished";
  const topCutPvByPlayerId = useMemo(() => {
    if (
      status !== "finished" ||
      !isTopCutTournamentType(typeTournamentName)
    ) {
      return undefined;
    }

    try {
      return getTopCutPvByPlayerId(rounds);
    } catch {
      return undefined;
    }
  }, [rounds, status, typeTournamentName]);

  // Ordena los jugadores sin mutar el arreglo original.
  const sortedPlayers = useMemo(() => sortPlayersByRanking(players), [players]);

  const totalPages = Math.max(1, Math.ceil(sortedPlayers.length / pageSize));

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  // Aplica paginacion local para no recargar la ruta.
  const paginatedPlayers = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return sortedPlayers.slice(start, start + pageSize);
  }, [sortedPlayers, currentPage, pageSize]);

  const handlePaginationClick: MouseEventHandler<HTMLDivElement> = (event) => {
    const target = event.target as HTMLElement;
    const link = target.closest("a");
    if (!link) return;

    event.preventDefault();
    const url = new URL(link.href);
    const pageParam = Number(url.searchParams.get("page") ?? 1);
    if (isNaN(pageParam) || pageParam < 1 || pageParam > totalPages) {
      return;
    }

    setCurrentPage(pageParam);
  };

  if (sortedPlayers.length === 0) {
    return (
      <div
        className={clsx(
          "border rounded-xl p-6 flex items-center justify-center w-full",
          classNames?.emptyState ??
            "border border-dashed border-six-ink/15 bg-six-surface text-six-mut",
        )}
      >
        No hay jugadores aún
      </div>
    );
  }

  return (
    <div
      className={clsx(
        "border rounded-xl px-4 py-3 w-full",
        classNames?.container ??
          "bg-six-surface border-six-ink/15 text-six-ink",
      )}
    >
      {showTitle && title && (
        <h2
          className={clsx(
            "text-lg font-bold mb-4 text-left text-six-ink",
            classNames?.title,
          )}
        >
          {title}
        </h2>
      )}

      <RankingDesktopTable
        players={paginatedPlayers}
        rounds={rounds}
        currentPage={currentPage}
        pageSize={pageSize}
        showPodium={shouldShowPodium}
        showDeckLink={shouldShowDeckLink}
        topCutPvByPlayerId={topCutPvByPlayerId}
        classNames={desktopClassNames}
      />

      <RankingMobileList
        players={paginatedPlayers}
        rounds={rounds}
        currentPage={currentPage}
        pageSize={pageSize}
        showPodium={shouldShowPodium}
        showDeckLink={shouldShowDeckLink}
        topCutPvByPlayerId={topCutPvByPlayerId}
        classNames={mobileClassNames}
      />

      {totalPages > 1 && (
        <div onClick={handlePaginationClick}>
          <PaginationLine
            totalPages={totalPages}
            currentPage={currentPage}
            pathname={pathname}
            searchParams={searchParams}
          />
        </div>
      )}
    </div>
  );
};
