"use client";

import Image from "next/image";
import { FiAward, FiTarget, FiTrendingUp } from "react-icons/fi";
import { IoLayersOutline, IoTrophyOutline } from "react-icons/io5";
import { TbPhotoEdit } from "react-icons/tb";
import type { ProfileTab } from "./ProfileSectionsTabs";
import { ProfileAvatarFrame } from "./ProfileAvatarFrame";
import type { ProfileDashboardSection } from "./ProfileDashboardSidebar";
import type { ProfileUser } from "./ProfileSection.types";
import { getAvatarUrl } from "@/utils/avatar-image";
import { getProfileBannerUrl } from "@/utils/profile-banner";
import { getProfileFrameUrl } from "@/utils/profile-frame";
import { ProfileStatCard } from "./ProfileStatCard";
import { PLAYER_PROFILE_FRAMES_ENABLED } from "@/config/features";

type Props = {
  user: ProfileUser;
  fullName: string;
  selectedAvatar: string;
  selectedBanner: string;
  selectedFrame: string;
  matchesPlayed: number;
  winrate: number;
  tournamentsPlayed: number;
  deckCountToShow: number;
  victoryPoints: number;
  onSectionChange: (section: ProfileDashboardSection) => void;
  onTabShortcut: (tab: ProfileTab) => void;
};

export const ProfileGeneralSection = ({
  user,
  fullName,
  selectedAvatar,
  selectedBanner,
  selectedFrame,
  matchesPlayed,
  winrate,
  tournamentsPlayed,
  deckCountToShow,
  victoryPoints,
  onSectionChange,
  onTabShortcut,
}: Props) => {
  return (
    <div className="space-y-8">
      <section className="relative isolate min-h-[320px] overflow-visible rounded-[2rem] bg-six-night shadow-six-pop sm:min-h-[360px] lg:min-h-[400px]">
        <div className="absolute inset-0 overflow-hidden rounded-[2rem]">
          <Image
            src={getProfileBannerUrl(selectedBanner)}
            alt="Banner de perfil"
            title="Banner de perfil"
            fill
            priority
            className="object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-six-night via-six-night/40 to-transparent" />
        </div>
        <button
          type="button"
          onClick={() => onSectionChange("banner")}
          aria-label="Cambiar fondo del perfil"
          className="absolute inset-0 z-[1] cursor-pointer"
        />
        <button
          type="button"
          onClick={() => onSectionChange("avatar")}
          title="Personalizar avatar"
          className="absolute right-3 top-3 z-20 flex h-10 w-10 items-center justify-center rounded-full bg-white text-six-night shadow-six-soft transition hover:scale-110 sm:bottom-4 sm:right-4 sm:top-auto"
        >
          <TbPhotoEdit className="h-5 w-5" />
        </button>

        <div className="relative z-10 flex min-h-[320px] flex-row items-end justify-between gap-6 px-6 pb-6 pt-24 sm:min-h-[360px] sm:px-10 sm:pt-28 lg:min-h-[400px] lg:px-14 lg:pt-32">
          <div className="flex flex-col items-start gap-5 sm:flex-row sm:items-end sm:gap-8">
            <ProfileAvatarFrame
              avatarSrc={getAvatarUrl(selectedAvatar || user.image)}
              avatarAlt={
                user.nickname ? `Avatar de ${user.nickname}` : "Avatar de usuario"
              }
              avatarTitle={
                user.nickname ? `Avatar de ${user.nickname}` : "Avatar de usuario"
              }
              frameSrc={
                PLAYER_PROFILE_FRAMES_ENABLED && selectedFrame
                  ? getProfileFrameUrl(selectedFrame)
                  : undefined
              }
            />
            <div className="space-y-2 text-left">
              <h1 className="break-all text-4xl font-extrabold leading-[0.9] tracking-[-0.05em] text-white sm:text-6xl">
                {user.nickname}
              </h1>
              <p className="text-sm text-white/80 sm:text-base">
                {fullName}
              </p>
              <div className="flex flex-wrap gap-3 text-xs text-six-mut">
                <button
                  type="button"
                  onClick={() => onTabShortcut("history")}
                  title="Ver torneos jugados"
                  className="inline-flex items-center gap-2 rounded-full bg-six-yel px-3 py-1.5 text-six-night transition hover:-translate-y-0.5"
                >
                  <IoTrophyOutline className="h-4 w-4" />
                  <span className="text-sm font-extrabold">
                    {tournamentsPlayed}
                  </span>
                  <span className="sr-only">Torneos jugados</span>
                </button>
                <button
                  type="button"
                  onClick={() => onTabShortcut("decks")}
                  title="Ver mazos"
                  className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-1.5 text-six-night transition hover:-translate-y-0.5"
                >
                  <IoLayersOutline className="h-4 w-4" />
                  <span className="text-sm font-extrabold">
                    {deckCountToShow}
                  </span>
                  <span className="sr-only">Mazos</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      <ProfileStatCard
        stats={[
          { tone: "yellow", label: "Win rate", value: `${winrate}%`, hint: `Basado en ${matchesPlayed} partidas`, icon: <FiTrendingUp /> },
          { tone: "pulse", label: "Puntos de victoria", value: victoryPoints, hint: "Acumulados", icon: <FiAward /> },
          { tone: "night", label: "ELO", value: user.eloPoints ?? 0, hint: "Ranking actual", icon: <FiTarget /> },
        ]}
      />
    </div>
  );
};
