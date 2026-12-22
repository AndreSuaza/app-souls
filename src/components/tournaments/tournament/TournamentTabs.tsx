"use client";

import type { ReactElement } from "react";
import clsx from "clsx";
import {
  IoPeopleOutline,
  IoPlayCircleOutline,
  IoListOutline,
  IoInformationCircleOutline,
  IoTrophyOutline,
} from "react-icons/io5";
export type TournamentTab =
  | "players"
  | "currentRound"
  | "rounds"
  | "topCut"
  | "information";

type Props = {
  active: TournamentTab;
  onChange: (tab: TournamentTab) => void;
  tournamentTitle: string;
  playersCount: number;
  tournamentStatus?: "pending" | "in_progress" | "finished" | "cancelled";
  tournamentFormat?: string;
  showTopCutTab?: boolean;
  bracketTabLabel?: string;
  hiddenTabs?: TournamentTab[];
};

const tabs: { id: TournamentTab; label: string; icon: ReactElement }[] = [
  { id: "players", label: "Jugadores", icon: <IoPeopleOutline size={18} /> },
  {
    id: "currentRound",
    label: "Ronda actual",
    icon: <IoPlayCircleOutline size={18} />,
  },
  { id: "rounds", label: "Rondas", icon: <IoListOutline size={18} /> },
  { id: "topCut", label: "Top 8", icon: <IoTrophyOutline size={18} /> },
  {
    id: "information",
    label: "Información",
    icon: <IoInformationCircleOutline size={18} />,
  },
];

const MIN_PLAYERS_FOR_ROUND = 4;

export const TournamentTabs = ({
  active,
  onChange,
  tournamentTitle,
  playersCount,
  tournamentStatus,
  tournamentFormat,
  showTopCutTab = false,
  bracketTabLabel = "Top 8",
  hiddenTabs,
}: Props) => {
  const canEnableCurrentRound =
    (tournamentFormat === "Elimination"
      ? playersCount >= 8
      : playersCount >= MIN_PLAYERS_FOR_ROUND) &&
    tournamentStatus !== "finished" &&
    tournamentStatus !== "cancelled";

  const visibleTabs = tabs.filter(
    (tab) =>
      (tab.id !== "currentRound" || canEnableCurrentRound) &&
      (tab.id !== "topCut" || showTopCutTab) &&
      !hiddenTabs?.includes(tab.id)
  );

  return (
    <>
      <div className="md:hidden font-bold text-six-ink text-lg truncate">
        {tournamentTitle}
      </div>

      <div className="hidden md:flex flex-col gap-3 border-b border-slate-200 dark:border-tournament-dark-border pb-2 md:flex-row md:items-center md:justify-between">
        <div className="font-bold text-six-ink text-lg lg:text-xl truncate max-w-[70%]">
          {tournamentTitle}
        </div>

        <div className="flex flex-1 gap-6 justify-start md:justify-center">
          {visibleTabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => onChange(tab.id)}
              className={clsx(
                "relative whitespace-nowrap text-sm font-medium transition-colors",
                active === tab.id
                  ? "text-six-vio"
                  : "text-six-mut hover:text-six-ink dark:hover:text-white"
              )}
            >
              {tab.id === "topCut" ? bracketTabLabel : tab.label}

              {active === tab.id && (
                <span className="absolute -bottom-2 left-0 right-0 h-[2px] bg-six-vio rounded-full" />
              )}
            </button>
          ))}
        </div>
      </div>

      <div className="md:hidden fixed bottom-0 left-0 right-0 z-30 border-t border-slate-200 dark:border-tournament-dark-border bg-six-surface">
        <div className="flex gap-2 py-1 px-4 overflow-x-auto sm:justify-center">
          {visibleTabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => onChange(tab.id)}
              className={clsx(
                "flex items-center gap-2 px-3 py-2 rounded-full text-xs font-medium whitespace-nowrap transition-colors",
                active === tab.id
                  ? "bg-six-vio/10 text-six-vio dark:bg-six-vio/20"
                  : "text-six-mut hover:text-six-ink dark:hover:text-white"
              )}
            >
              {tab.icon}
              {tab.id === "topCut" ? bracketTabLabel : tab.label}
            </button>
          ))}
        </div>
      </div>
    </>
  );
};
