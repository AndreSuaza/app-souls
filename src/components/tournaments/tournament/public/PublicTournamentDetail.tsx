"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type MouseEvent,
} from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import {
  IoArrowBackOutline,
  IoChevronDownOutline,
  IoLocationOutline,
} from "react-icons/io5";
import { FiRefreshCw } from "react-icons/fi";
import { FaFacebookF, FaWhatsapp } from "react-icons/fa";
import { FaXTwitter } from "react-icons/fa6";
import { GiCardDraw } from "react-icons/gi";
import { AnimatePresence, motion } from "framer-motion";
import { associateDeckToTournamentAction } from "@/actions/tournaments/associate-deck-to-tournament.action";
import { getPublicTournamentDetailAction } from "@/actions/tournaments/get-public-tournament-detail.action";
import { Map } from "@/components/map/Map";
import { TournamentRankingPanel } from "@/components/perfil/TournamentRankingPanel";
import { MarkdownContent } from "@/components/ui/markdown/MarkdownContent";
import { Modal } from "@/components/ui/modal/modal";
import {
  type Deck,
  type MatchInterface,
  type PublicTournamentDetail,
} from "@/interfaces";
import { useToastStore, useUIStore } from "@/store";
import { useSession } from "next-auth/react";
import { MatchCard } from "../current-round/MarchCard";
import { RoundHistoryCardBase } from "../hisotry/RoundHistoryCardBase";
import { ResultButton } from "../current-round/ResultButton";
import { orderMatchesByBye } from "@/utils/matches";
import { TopCutBracket } from "../top-cut/TopCutBracket";
import { isBracketStage, isTopCutTournamentType } from "@/logic";

type Props = {
  initialTournament: PublicTournamentDetail;
};

const EMPTY_ROUNDS: [] = [];

const UserDeckLibrary = dynamic(
  () =>
    import("@/components/mazos/deck-library/UserDeckLibrary").then(
      (mod) => mod.UserDeckLibrary,
    ),
  { ssr: false },
);

const TournamentDeckConfirmModal = dynamic(
  () =>
    import("@/components/perfil/TournamentDeckConfirmModal").then(
      (mod) => mod.TournamentDeckConfirmModal,
    ),
  { ssr: false },
);

export function PublicTournamentDetail({ initialTournament }: Props) {
  const { data: session, status: sessionStatus } = useSession();
  const [tournamentData, setTournamentData] =
    useState<PublicTournamentDetail>(initialTournament);
  const showLoading = useUIStore((s) => s.showLoading);
  const hideLoading = useUIStore((s) => s.hideLoading);
  const showToast = useToastStore((s) => s.showToast);
  const [isDescriptionOpen, setIsDescriptionOpen] = useState(
    initialTournament.tournament?.status === "pending",
  );
  const [isDeckModalOpen, setIsDeckModalOpen] = useState(false);
  const [isDeckConfirmModalOpen, setIsDeckConfirmModalOpen] = useState(false);
  const [selectedDeck, setSelectedDeck] = useState<Deck | null>(null);
  const [associatedDeckId, setAssociatedDeckId] = useState<string | null>(null);

  const { tournament, players, rounds = EMPTY_ROUNDS, store } = tournamentData;
  const currentTournamentPlayer = useMemo(
    () =>
      session?.user?.idd
        ? players.find((player) => player.userId === session.user.idd) ?? null
        : null,
    [players, session?.user?.idd],
  );
  const canAssociateDeck =
    sessionStatus === "authenticated" &&
    tournament?.status === "pending" &&
    Boolean(currentTournamentPlayer) &&
    !associatedDeckId;

  useEffect(() => {
    setAssociatedDeckId(currentTournamentPlayer?.deckId ?? null);
  }, [currentTournamentPlayer?.deckId]);


  const formattedDate = useMemo(() => {
    if (!tournament?.date) return "";
    const date = new Date(tournament.date);
    const parts = new Intl.DateTimeFormat("es-CO", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    }).formatToParts(date);
    const day = parts.find((part) => part.type === "day")?.value ?? "";
    const month = parts.find((part) => part.type === "month")?.value ?? "";
    const year = parts.find((part) => part.type === "year")?.value ?? "";
    return `${day} de ${month} ${year}`;
  }, [tournament?.date]);

  const tournamentShareUrl = useMemo(() => {
    if (!tournament?.id) return "https://soulsinxtinction.com/torneos";
    return `https://soulsinxtinction.com/torneos/${tournament.id}`;
  }, [tournament?.id]);

  const whatsappShareLink = `https://wa.me/?text=${encodeURIComponent(
    tournamentShareUrl,
  )}`;
  const facebookShareLink = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(
    tournamentShareUrl,
  )}`;
  const xShareLink = `https://twitter.com/intent/tweet?url=${encodeURIComponent(
    tournamentShareUrl,
  )}`;

  const shareButtonClass =
    "inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full shadow-six-soft transition duration-200 hover:-translate-y-1 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-six-vio";

  // Valida coordenadas para renderizar el mapa solo si son confiables.
  const hasValidCoordinates =
    Number.isFinite(store.lat) &&
    Number.isFinite(store.lgn) &&
    Math.abs(store.lat) <= 90 &&
    Math.abs(store.lgn) <= 180;

  const currentRound = useMemo(() => {
    if (rounds.length === 0) return undefined;
    return rounds[rounds.length - 1];
  }, [rounds]);
  const orderedCurrentMatches = useMemo(
    () => orderMatchesByBye(currentRound?.matches ?? []),
    [currentRound?.matches],
  );

  // Ordena la ronda actual primero y luego el resto en descendente.
  const historyRounds = useMemo(() => {
    if (!tournament || rounds.length === 0) return [];

    const currentRoundNumber =
      tournament.status === "finished"
        ? tournament.currentRoundNumber
        : tournament.currentRoundNumber + 1;

    return [...rounds].sort((a, b) => {
      if (a.roundNumber === currentRoundNumber) return -1;
      if (b.roundNumber === currentRoundNumber) return 1;
      return b.roundNumber - a.roundNumber;
    });
  }, [rounds, tournament]);

  const showCurrentRoundSection = tournament?.status === "in_progress";
  const showPodium = tournament?.status === "finished";
  const isElimination = tournament?.format === "Elimination";
  const showTopCutSection =
    isElimination || isTopCutTournamentType(tournament?.typeTournamentName);
  const hasGeneratedBracket = rounds.some((round) =>
    isBracketStage(round.stage),
  );

  useEffect(() => {
    hideLoading();
  }, [hideLoading]);

  const handleReload = useCallback(async () => {
    if (!tournament) return;
    showLoading("Actualizando torneo...");

    try {
      const refreshed = await getPublicTournamentDetailAction({
        tournamentId: tournament.id,
      });

      if (!refreshed) {
        showToast("Torneo no encontrado.", "error");
        return;
      }

      setTournamentData(refreshed);
    } catch (error) {
      showToast(
        error instanceof Error
          ? error.message
          : "No se pudo actualizar el torneo",
        "error",
      );
    } finally {
      hideLoading();
    }
  }, [showLoading, hideLoading, showToast, tournament]);

  const handleOpenDeckModal = () => {
    setIsDeckModalOpen(true);
  };

  const handleDeckSelect = (
    deck: Deck,
    event: MouseEvent<HTMLAnchorElement>,
  ) => {
    event.preventDefault();
    event.stopPropagation();
    setSelectedDeck(deck);
    setIsDeckModalOpen(false);
    setIsDeckConfirmModalOpen(true);
  };

  const handleAssociateDeck = async (deckId: string) => {
    if (!tournament) return;
    showLoading("Asociando mazo...");

    try {
      const result = await associateDeckToTournamentAction({
        tournamentId: tournament.id,
        deckId,
      });

      setAssociatedDeckId(result.deckId);
      setTournamentData((current) => ({
        ...current,
        players: current.players.map((player) =>
          player.id === currentTournamentPlayer?.id
            ? { ...player, deckId: result.deckId }
            : player,
        ),
      }));
      setIsDeckModalOpen(false);
      setIsDeckConfirmModalOpen(false);
      setSelectedDeck(null);
      showToast("Mazo asociado correctamente.", "success");
    } catch (error) {
      showToast(
        error instanceof Error ? error.message : "No se pudo asociar el mazo.",
        "error",
      );
    } finally {
      hideLoading();
    }
  };

  // Render simple VS para rondas no finalizadas en vista publica/perfil
  const renderVS = () => (
    <div className="hidden w-full items-center justify-center md:flex">
      <span className="text-sm font-semibold text-six-mut">
        VS
      </span>
    </div>
  );

  // Elimina el resultado solo para UI (no muta el original)
  const stripMatchResult = (match: MatchInterface): MatchInterface => ({
    ...match,
    result: null,
  });

  // Botones de resultado reutilizables renderizados en solo lectura.
  const renderResultButtons = (match: MatchInterface, allowDraw = true) => (
    <div
      className={`grid ${allowDraw ? "grid-cols-3" : "grid-cols-2"} gap-2 w-full md:flex md:items-center md:justify-center`}
    >
      <div className="flex justify-end">
        <ResultButton
          label="Victoria"
          variant="p1"
          active={match.result === "P1"}
          readOnly
          onClick={() => {}}
        />
      </div>

      {allowDraw && (
        <div className="flex justify-center">
          <ResultButton
            label="Empate"
            variant="draw"
            active={match.result === "DRAW"}
            readOnly
            onClick={() => {}}
          />
        </div>
      )}

      <div className="flex justify-start">
        <ResultButton
          label="Victoria"
          variant="p2"
          active={match.result === "P2"}
          readOnly
          onClick={() => {}}
        />
      </div>
    </div>
  );

  return (
    <>
      <div className="relative min-h-screen flex flex-col items-stretch justify-center bg-six-paper font-display text-six-ink overflow-hidden px-4 pb-14 pt-4 md:pt-8 sm:px-6 lg:px-8">
      <div className="absolute inset-0 hidden" />

      <div className="w-full max-w-7xl mx-auto flex flex-col space-y-3">
        <div className="flex justify-start">
          <Link
            href="/torneos"
            title="Volver a torneos"
            className="group inline-flex h-10 items-center gap-2 rounded-full bg-six-surface pl-3 pr-4 text-sm font-bold text-six-ink ring-1 ring-six-ink/15 transition hover:ring-six-ink/40"
          >
            <IoArrowBackOutline className="h-4 w-4 transition-transform group-hover:-translate-x-1" />
            Volver a torneos
          </Link>
        </div>

        <div className="relative z-10 w-full rounded-2xl border border-six-ink/15 bg-six-surface p-6 shadow-six-soft md:p-8 flex flex-col gap-8">
          <div className="space-y-6">
            {tournament && (
              <div className="rounded-xl bg-six-surface">
                <div className="flex flex-col gap-4 lg:flex-row lg:items-stretch lg:justify-between">
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center gap-2 text-xs font-label text-six-mut">
                      <span>{store.name}</span>
                      <span
                        className={`w-fit rounded-full px-3 py-1 text-xs font-semibold ${
                          tournament.status === "in_progress"
                            ? "bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-200"
                            : tournament.status === "finished"
                              ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-200"
                              : "bg-amber-50 text-amber-700 dark:bg-amber-900/30 dark:text-amber-200"
                        }`}
                      >
                        {tournament.status === "in_progress"
                          ? "En progreso"
                          : tournament.status === "finished"
                            ? "Finalizado"
                            : "Pendiente"}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                      <h1 className="text-3xl font-extrabold leading-[0.95] tracking-[-0.05em] text-six-ink md:text-5xl">
                        {tournament.title}
                      </h1>
                      <span className="h-5 w-px bg-six-ink/10" />
                      <p className="text-lg font-semibold text-six-ink">
                        {formattedDate}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 text-xs font-semibold tracking-[0.12em] text-six-mut">
                      <div className="flex items-center gap-2">
                        <IoLocationOutline className="text-six-mag" />
                        <span>
                          {store.city}, {store.country}
                        </span>
                      </div>
                      <span>{store.address}</span>
                      {tournament.description && (
                        <>
                          <span className="h-4 w-px bg-six-ink/10" />
                          <button
                            type="button"
                            onClick={() =>
                              setIsDescriptionOpen((prev) => !prev)
                            }
                            className="flex items-center gap-1 transition-colors hover:text-six-mag"
                          >
                            {isDescriptionOpen
                              ? "Ocultar descripción"
                              : "Ver descripción"}
                            <IoChevronDownOutline
                              className={`transition-transform ${
                                isDescriptionOpen ? "rotate-180" : ""
                              }`}
                            />
                          </button>
                        </>
                      )}
                    </div>

                  </div>

                  <div className="flex min-h-full flex-col justify-between gap-3 lg:items-end">
                    <div className="flex flex-col items-start gap-3 lg:items-end">
                      <div className="flex items-center gap-3">
                        <Link
                          href={whatsappShareLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          title="Compartir en WhatsApp"
                          aria-label="Compartir en WhatsApp"
                          className={`${shareButtonClass} bg-[#25d366] text-white`}
                        >
                          <FaWhatsapp className="h-4 w-4" />
                        </Link>
                        <Link
                          href={facebookShareLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          title="Compartir en Facebook"
                          aria-label="Compartir en Facebook"
                          className={`${shareButtonClass} bg-[#1877f2] text-white`}
                        >
                          <FaFacebookF className="h-4 w-4" />
                        </Link>
                        <Link
                          href={xShareLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          title="Compartir en X"
                          aria-label="Compartir en X"
                          className={`${shareButtonClass} bg-black text-white`}
                        >
                          <FaXTwitter className="h-4 w-4" />
                        </Link>
                      </div>
                      {canAssociateDeck && (
                        <button
                          type="button"
                          onClick={handleOpenDeckModal}
                          title="Asociar mazo"
                          className="inline-flex h-10 items-center justify-center gap-2 rounded-2xl border border-yellow-300 bg-yellow-400 px-4 text-sm font-black text-six-ink shadow-six-soft transition hover:bg-yellow-300 focus:outline-none focus:ring-2 focus:ring-yellow-300"
                        >
                          <GiCardDraw className="h-5 w-5" />
                          Asociar mazo
                        </button>
                      )}
                      {tournament.status === "in_progress" && (
                        <button
                          type="button"
                          title="Actualizar torneo"
                          onClick={handleReload}
                          className="rounded-full p-1 text-six-mut transition hover:bg-six-ink/10 hover:text-six-mag"
                        >
                          <FiRefreshCw className="h-4 w-4" />
                        </button>
                      )}
                    </div>

                    <div className="mt-auto flex text-right gap-3 text-sm text-six-mut lg:max-w-xs" />
                  </div>
                </div>

                <AnimatePresence initial={false}>
                  {isDescriptionOpen && tournament.description && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.25, ease: "easeOut" }}
                      className="overflow-hidden"
                    >
                      <div className="pt-3 text-base text-six-ink">
                        <MarkdownContent
                          content={tournament.description}
                          className="text-base md:text-lg"
                        />
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            )}

            {showTopCutSection && hasGeneratedBracket && (
              <TopCutBracket
                rounds={rounds}
                players={players}
                compact
                bracketType={isElimination ? "elimination" : "topCut"}
              />
            )}

            {tournament && (
              <div className="space-y-4">
                {showCurrentRoundSection && (
                  <>
                    <h3 className="text-base font-semibold text-six-ink">
                      Ronda actual
                    </h3>

                    {currentRound ? (
                      <div className="flex flex-col gap-3">
                        {orderedCurrentMatches.map((match, index) => (
                          <MatchCard
                            key={match.id}
                            match={stripMatchResult(match)}
                            tableNumber={index + 1}
                            players={players}
                            readOnly
                            decorated
                            allowDraw={!isBracketStage(currentRound?.stage)}
                            renderResult={() => renderVS()}
                          />
                        ))}
                      </div>
                    ) : (
                      <div className="rounded-2xl border border-dashed border-six-ink/15 bg-six-surface p-6 text-sm text-six-mut">
                        Aún no se ha generado la ronda actual.
                      </div>
                    )}
                  </>
                )}
              </div>
            )}
          </div>

          {showTopCutSection && !hasGeneratedBracket && (
            <TopCutBracket
              rounds={rounds}
              players={players}
              compact
              bracketType={isElimination ? "elimination" : "topCut"}
            />
          )}

          {tournament && (
            <div className="space-y-4">
              <h3 className="text-2xl font-extrabold tracking-[-0.04em] text-six-ink md:text-3xl">
                Clasificación general
              </h3>

              <TournamentRankingPanel
                players={players}
                rounds={rounds}
                status={tournament.status}
                typeTournamentName={tournament.typeTournamentName}
                showPodium={showPodium}
                showTitle={false}
              />
            </div>
          )}

          <div className="space-y-4">
            <h3 className="text-2xl font-extrabold tracking-[-0.04em] text-six-ink md:text-3xl">
              Historial de rondas
            </h3>

            {historyRounds.length === 0 ? (
              <div className="flex items-center justify-center rounded-2xl border border-dashed border-six-ink/15 bg-six-surface p-6 text-six-mut">
                Aún no se han generado rondas.
              </div>
            ) : (
              <div className="space-y-4">
                {historyRounds.map((round) => {
                  const isCurrentRound =
                    tournament?.status === "in_progress" &&
                    round.roundNumber === tournament.currentRoundNumber + 1;

                  const status = isCurrentRound ? "IN_PROGRESS" : "FINISHED";

                  return (
                    <RoundHistoryCardBase
                      key={round.id}
                      round={round}
                      players={players}
                      status={status}
                      matches={
                        status === "IN_PROGRESS"
                          ? round.matches.map(stripMatchResult)
                          : round.matches
                      }
                      readOnly
                      allowDraw={!isBracketStage(round.stage)}
                      allowExpand={false}
                      renderResult={(match) =>
                        status === "IN_PROGRESS"
                          ? renderVS()
                          : renderResultButtons(match, !isBracketStage(round.stage))
                      }
                    />
                  );
                })}
              </div>
            )}
          </div>

          <div className="space-y-4">
            <div className="rounded-xl border border-six-ink/15 bg-six-surface">
              {hasValidCoordinates ? (
                <Map
                  className="h-[280px] w-full rounded-2xl"
                  lat={store.lat}
                  lgn={store.lgn}
                  title={store.name}
                />
              ) : (
                <div className="flex h-[280px] items-center justify-center rounded-2xl border border-dashed border-six-ink/15 bg-six-paper text-sm text-six-mut">
                  Mapa no disponible.
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
      </div>

      {isDeckModalOpen && (
        <Modal
          className="left-1/2 top-1/2 w-[94%] max-w-5xl -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-2xl border border-six-ink/10 bg-six-surface shadow-2xl transition-all"
          close={() => setIsDeckModalOpen(false)}
        >
          <div className="flex max-h-[80vh] w-full flex-col overflow-hidden">
            <div className="border-b border-six-ink/10 bg-six-paper px-5 py-4">
              <h1 className="text-lg font-bold text-six-ink sm:text-2xl">
                Mis mazos
              </h1>
            </div>
            <div className="overflow-auto px-5 pb-6 pt-5">
              <UserDeckLibrary
                archetypes={[]}
                hasSession={sessionStatus === "authenticated"}
                onSelect={handleDeckSelect}
                minCardsNumber={40}
                tournamentFilter="all"
              />
            </div>
          </div>
        </Modal>
      )}

      {isDeckConfirmModalOpen && selectedDeck && (
        <TournamentDeckConfirmModal
          deck={selectedDeck}
          hasSession={sessionStatus === "authenticated"}
          onConfirm={() => handleAssociateDeck(selectedDeck.id)}
          onChangeDeck={() => {
            setIsDeckConfirmModalOpen(false);
            setSelectedDeck(null);
            setIsDeckModalOpen(true);
          }}
          onClose={() => {
            setIsDeckConfirmModalOpen(false);
            setSelectedDeck(null);
          }}
        />
      )}
    </>
  );
}
