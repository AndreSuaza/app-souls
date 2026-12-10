"use client";

import { useEffect, useState } from "react";
import { useParams, notFound } from "next/navigation";
import { useTournamentStore, useUIStore } from "@/store";
import { TournamentCurrentRound } from "@/components/tournaments/tournament/current-round/TournamentCurrentRound";
import { TournamentRoundsHistory } from "@/components/tournaments/tournament/hisotry/TournamentRoundsHistory";
import { TournamentInformation } from "@/components/tournaments/tournament/information/TournamentInformation";
import { TournamentPlayersView } from "@/components/tournaments/tournament/players/TournamentPlayersView";
import {
  TournamentTabs,
  type TournamentTab,
} from "@/components/tournaments/tournament/TournamentTabs";
import { TopCutBracket } from "@/components/tournaments/tournament/top-cut/TopCutBracket";
import { isTopCutTournamentType } from "@/logic";

export default function TournamentAdminPage() {
  const id = useParams<{ id: string }>()?.id;
  const {
    tournament,
    fetchTournament,
    players,
    rounds,
    error,
    reorderEliminationBracket,
  } =
    useTournamentStore();
  const hideLoading = useUIStore((s) => s.hideLoading);
  const isElimination = tournament?.format === "Elimination";
  const canShowCurrentRound =
    !isElimination || players.length >= 8;
  const showTopCutTab =
    isElimination ||
    (tournament?.status === "finished" &&
      isTopCutTournamentType(tournament.typeTournamentName));

  useEffect(() => {
    hideLoading(); // La navegación terminó
  }, [hideLoading]);

  const [activeTab, setActiveTab] = useState<TournamentTab>("currentRound");

  useEffect(() => {
    if (!id) return;
    fetchTournament(id);
  }, [id, fetchTournament]);

  useEffect(() => {
    const handleTabChange = (event: Event) => {
      const detail = (event as CustomEvent<TournamentTab>).detail;
      if (
        detail === "players" ||
        detail === "currentRound" ||
        detail === "rounds" ||
        detail === "topCut" ||
        detail === "information"
      ) {
        setActiveTab(detail);
      }
    };

    window.addEventListener("changeTournamentTab", handleTabChange);
    return () => {
      window.removeEventListener("changeTournamentTab", handleTabChange);
    };
  }, []);

  // Validación de pestaña activa según estado del torneo y jugadores
  useEffect(() => {
    // Esperar a que el torneo esté cargado
    if (!tournament) return;

    if (activeTab === "topCut" && !showTopCutTab) {
      setActiveTab("players");
      return;
    }

    if (activeTab === "currentRound" && !canShowCurrentRound) {
      setActiveTab("players");
      return;
    }

    // Si el torneo finalizó:
    // - se permite "players" y "rounds"
    // - se bloquea "currentRound"
    if (tournament.status === "finished") {
      if (activeTab === "currentRound") {
        setActiveTab("players");
      }
      return;
    }

    // Si no hay mínimo de jugadores, solo forzar si NO estás ya en players
    if (players.length < 4) {
      if (activeTab !== "players" && activeTab !== "information") {
        setActiveTab("players");
      }
      return;
    }
  }, [tournament, players.length, activeTab, showTopCutTab, canShowCurrentRound]);

  if (error === "Torneo no encontrado") {
    notFound();
  }

  if (!tournament) return null;

  return (
    <div className="space-y-6 pb-20 md:pb-0">
      <TournamentTabs
        active={activeTab}
        onChange={setActiveTab}
        tournamentTitle={tournament?.title ?? "Torneo"}
        playersCount={players.length}
        tournamentStatus={tournament?.status}
        tournamentFormat={tournament?.format}
        showTopCutTab={showTopCutTab}
        bracketTabLabel={isElimination ? "Eliminación" : "Top 8"}
      />

      {activeTab === "players" && <TournamentPlayersView />}

      {activeTab === "currentRound" && canShowCurrentRound && (
        <TournamentCurrentRound />
      )}

      {activeTab === "rounds" && <TournamentRoundsHistory />}

      {activeTab === "topCut" && showTopCutTab && (
        <TopCutBracket
          rounds={rounds}
          players={players}
          bracketType={isElimination ? "elimination" : "topCut"}
          editable={isElimination}
          onReorder={isElimination ? reorderEliminationBracket : undefined}
        />
      )}

      {activeTab === "information" && <TournamentInformation />}
    </div>
  );
}
