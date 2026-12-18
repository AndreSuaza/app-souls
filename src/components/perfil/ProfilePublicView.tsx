"use client";

import Image from "next/image";
import { FiTrendingUp } from "react-icons/fi";
import {
  IoGameControllerOutline,
  IoLayersOutline,
  IoTrophyOutline,
} from "react-icons/io5";
import { ProfileSectionsStack } from "./ProfileSectionsStack";
import { ProfileTournamentHistorySection } from "./ProfileTournamentHistorySection";
import { ProfilePublicDecksSection } from "./ProfilePublicDecksSection";
import { ProfileAvatarFrame } from "./ProfileAvatarFrame";
import { getAvatarUrl } from "@/utils/avatar-image";
import { getProfileBannerUrl } from "@/utils/profile-banner";
import { ProfileStatCard } from "./ProfileStatCard";
import type { Deck, DeckPagination } from "@/interfaces";

type TournamentStatus = "pending" | "in_progress" | "finished" | "cancelled";

type TournamentHistoryItem = {
  id: string;
  title: string;
  date: string;
  status: TournamentStatus;
  playersCount: number;
};

type PublicUser = {
  id: string;
  nickname?: string | null;
  name?: string | null;
  lastname?: string | null;
  image?: string | null;
  bannerImage?: string | null;
  frameImage?: string | null;
  matchesPlayed?: number | null;
  eloPoints?: number | null;
  tournamentsPlayed?: number | null;
};

type DeckLibraryData = {
  decks: Deck[];
  pagination: DeckPagination;
  likedDeckIds: string[];
};

type Props = {
  user: PublicUser;
  tournaments: TournamentHistoryItem[];
  publicDecksCount: number;
  deckLibrary: DeckLibraryData;
  hasSession: boolean;
};

export const ProfilePublicView = ({
  user,
  tournaments,
  publicDecksCount,
  deckLibrary,
  hasSession,
}: Props) => {
  const matchesPlayed = user.matchesPlayed ?? 0;
  const eloPoints = user.eloPoints ?? 0;
  const winrateRaw = matchesPlayed > 0 ? (eloPoints / matchesPlayed) * 100 : 0;
  const winrate = Math.min(100, Math.max(0, Math.round(winrateRaw)));
  const tournamentsPlayed = tournaments.length;
  const handleTournamentSelect = (tournamentId: string) => {
    window.open(`/torneos/${tournamentId}`, "_blank", "noopener,noreferrer");
  };

  return (
    <div className="min-h-screen bg-six-paper font-display text-six-ink">
      <div className="mx-auto flex w-full max-w-[1300px] flex-col gap-8 px-4 pb-10 pt-6">
        <section className="relative isolate min-h-[320px] overflow-visible rounded-[2rem] bg-six-night shadow-six-pop sm:min-h-[360px] lg:min-h-[400px]">
          <div className="absolute inset-0 overflow-hidden rounded-[2rem]">
            <Image
              src={getProfileBannerUrl(user.bannerImage)}
              alt="Banner de perfil"
              title="Banner de perfil"
              fill
              priority
              className="object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-six-night via-six-night/40 to-transparent" />
          </div>

          <div className="relative z-10 flex min-h-[320px] flex-row items-end justify-between gap-6 px-6 pb-6 pt-24 sm:min-h-[360px] sm:px-10 sm:pt-28 lg:min-h-[400px] lg:px-14 lg:pt-32">
            <div className="flex flex-col items-start gap-5 sm:flex-row sm:items-end sm:gap-8">
              <ProfileAvatarFrame
                avatarSrc={getAvatarUrl(user.image)}
                avatarAlt={
                  user.nickname
                    ? `Avatar de ${user.nickname}`
                    : "Avatar de usuario"
                }
                avatarTitle={
                  user.nickname
                    ? `Avatar de ${user.nickname}`
                    : "Avatar de usuario"
                }
                avatarClassName="cursor-crosshair"
                className="cursor-crosshair"
              />
              <div className="space-y-2 text-left">
                <h1 className="break-all text-4xl font-extrabold leading-[0.9] tracking-[-0.05em] text-white sm:text-6xl">
                  {user.nickname}
                </h1>
                <p className="text-sm text-white/80 sm:text-base">
                  {[user.name, user.lastname].filter(Boolean).join(" ")}
                </p>
                <div className="flex flex-wrap gap-3 text-xs text-six-mut">
                  <a
                    href="#public-tournaments"
                    title="Ver torneos jugados"
                    className="inline-flex items-center gap-2 rounded-full bg-six-yel px-3 py-1.5 text-six-night transition hover:-translate-y-0.5"
                  >
                    <IoTrophyOutline className="h-4 w-4" />
                    <span className="text-sm font-extrabold">
                      {tournamentsPlayed}
                    </span>
                    <span className="sr-only">Torneos jugados</span>
                  </a>
                  <a
                    href="#public-decks"
                    title="Ver mazos públicos"
                    className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-1.5 text-six-night transition hover:-translate-y-0.5"
                  >
                    <IoLayersOutline className="h-4 w-4" />
                    <span className="text-sm font-extrabold">
                      {publicDecksCount}
                    </span>
                    <span className="sr-only">Mazos públicos</span>
                  </a>
                </div>
              </div>
            </div>
          </div>
        </section>

        <ProfileStatCard
          stats={[
            { tone: "yellow", label: "Win rate", value: `${winrate}%`, hint: `Basado en ${matchesPlayed} partidas`, icon: <FiTrendingUp /> },
            { tone: "pulse", label: "Partidas jugadas", value: matchesPlayed, hint: "Total registradas", icon: <IoGameControllerOutline /> },
            { tone: "night", label: "ELO", value: eloPoints, hint: "Ranking actual", icon: <IoTrophyOutline /> },
          ]}
        />

        <ProfileSectionsStack
          sections={[
            {
              id: "public-tournaments",
              content: (
                <div id="public-tournaments">
                  <ProfileTournamentHistorySection
                    tournaments={tournaments}
                    onSelectTournament={handleTournamentSelect}
                  />
                </div>
              ),
            },
            {
              id: "public-decks",
              content: (
                <ProfilePublicDecksSection
                  userId={user.id}
                  initialDecks={deckLibrary.decks}
                  initialPagination={deckLibrary.pagination}
                  initialLikedDeckIds={deckLibrary.likedDeckIds}
                  hasSession={hasSession}
                />
              ),
            },
          ]}
        />
      </div>
    </div>
  );
};
