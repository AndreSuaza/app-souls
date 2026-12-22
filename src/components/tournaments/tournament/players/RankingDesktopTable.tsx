"use client";

import clsx from "clsx";
import { RoundInterface, TournamentPlayerInterface } from "@/interfaces";
import { RankBadge } from "./RankBadge";
import { PlayerCell } from "./PlayerCell";
import { calculatePlayerRecord, formatRecord } from "@/utils/ranking";

export type RankingDesktopTableClassNames = {
  wrapper?: string;
  table?: string;
  headerRow?: string;
  headerCell?: string;
  row?: string;
  cell?: string;
};

interface Props {
  players: TournamentPlayerInterface[];
  rounds: RoundInterface[];
  currentPage: number;
  pageSize: number;
  showPodium?: boolean;
  showDeckLink?: boolean;
  topCutPvByPlayerId?: ReadonlyMap<string, number>;
  classNames?: RankingDesktopTableClassNames;
}

export const RankingDesktopTable = ({
  players,
  rounds,
  currentPage,
  pageSize,
  showPodium = true,
  showDeckLink = false,
  topCutPvByPlayerId,
  classNames,
}: Props) => {
  return (
    <div className={clsx("hidden md:block", classNames?.wrapper)}>
      <table className={clsx("w-full border-collapse", classNames?.table)}>
        <thead>
          <tr
            className={clsx(
              "text-sm text-six-mut border-b border-slate-200 dark:border-tournament-dark-border",
              classNames?.headerRow
            )}
          >
            <th
              className={clsx("py-2 text-left w-12", classNames?.headerCell)}
            >
              #
            </th>
            <th className={clsx("py-2 text-left", classNames?.headerCell)}>
              Jugador
            </th>
            <th className={clsx("py-2 text-center", classNames?.headerCell)}>
              Puntos
            </th>
            <th className={clsx("py-2 text-center", classNames?.headerCell)}>
              Buchholz
            </th>
            <th className={clsx("py-2 text-center", classNames?.headerCell)}>
              Record
            </th>
          </tr>
        </thead>

        <tbody>
          {players.map((player, index) => {
            const rank = (currentPage - 1) * pageSize + index + 1;
            const topCutPv = topCutPvByPlayerId?.get(player.id);

            return (
              <tr
                key={player.id}
                className={clsx(
                  "border-b last:border-none border-slate-200 dark:border-tournament-dark-border",
                  classNames?.row
                )}
              >
                <td
                  className={clsx(
                    "py-3 text-six-ink",
                    classNames?.cell
                  )}
                >
                  <RankBadge rank={rank} showPodium={showPodium} />
                </td>

                <td
                  className={clsx(
                    "py-3 text-six-ink",
                    classNames?.cell
                  )}
                >
                  <div className="flex items-center gap-2">
                    <PlayerCell player={player} showDeckLink={showDeckLink} />
                    {topCutPv !== undefined && (
                      <span className="shrink-0 rounded-full border border-amber-300 bg-amber-50 px-2 py-0.5 text-xs font-bold text-amber-700 dark:border-amber-500/40 dark:bg-amber-500/10 dark:text-amber-200">
                        +{topCutPv} PV
                      </span>
                    )}
                  </div>
                </td>

                <td
                  className={clsx(
                    "py-3 text-center font-bold text-six-ink",
                    classNames?.cell
                  )}
                >
                  {player.points}
                </td>

                <td
                  className={clsx(
                    "py-3 text-center text-six-ink",
                    classNames?.cell
                  )}
                >
                  {player.buchholz}
                </td>

                <td
                  className={clsx(
                    "py-3 text-center text-six-ink",
                    classNames?.cell
                  )}
                >
                  {formatRecord(calculatePlayerRecord(player.id, rounds))}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};
