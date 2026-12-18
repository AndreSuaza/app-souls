"use client";

import Image from "next/image";
import clsx from "clsx";
import { useState } from "react";
import { IoCheckmark, IoPersonCircleOutline } from "react-icons/io5";
import { ProfileAvatarFrame } from "./ProfileAvatarFrame";
import type { ProfileCosmeticItem } from "./ProfileSection.types";
import { getAvatarUrl, getAvatarValue } from "@/utils/avatar-image";
import {
  getProfileBannerUrl,
  getProfileBannerValue,
} from "@/utils/profile-banner";
import { getProfileFrameUrl, getProfileFrameValue } from "@/utils/profile-frame";
import { PLAYER_PROFILE_FRAMES_ENABLED } from "@/config/features";

export type ProfileCustomizeTab = "avatar" | "frame" | "banner";

type Props = {
  nickname?: string | null;
  fullName: string;
  userImage?: string | null;
  selectedAvatar: string;
  selectedFrame: string;
  selectedBanner: string;
  avatarItems: ProfileCosmeticItem[];
  frameItems: ProfileCosmeticItem[];
  bannerItems: ProfileCosmeticItem[];
  hasChanges: boolean;
  initialTab?: ProfileCustomizeTab;
  onSelectAvatar: (avatar: ProfileCosmeticItem) => void;
  onSelectFrame: (frame: ProfileCosmeticItem | null) => void;
  onSelectBanner: (banner: ProfileCosmeticItem) => void;
  onCancel: () => void;
  onSave: () => void;
};

const optionClassName = (isSelected: boolean) =>
  clsx(
    "group relative flex min-w-0 flex-col rounded-2xl p-2 text-left transition duration-200",
    isSelected
      ? "bg-six-yel text-six-night shadow-six-soft"
      : "bg-six-ink/5 text-six-ink hover:-translate-y-1 hover:bg-six-ink/10",
  );

const SelectedMark = () => (
  <span className="absolute right-3 top-3 z-10 flex h-7 w-7 items-center justify-center rounded-full bg-six-night text-white">
    <IoCheckmark className="h-4 w-4" />
  </span>
);

// Personalización del perfil en un solo lugar: la vista previa de arriba
// muestra avatar, marco y fondo juntos, y se guarda todo con un único botón.
export const ProfileCustomizeSection = ({
  nickname,
  fullName,
  userImage,
  selectedAvatar,
  selectedFrame,
  selectedBanner,
  avatarItems,
  frameItems,
  bannerItems,
  hasChanges,
  initialTab = "avatar",
  onSelectAvatar,
  onSelectFrame,
  onSelectBanner,
  onCancel,
  onSave,
}: Props) => {
  const [activeTab, setActiveTab] = useState<ProfileCustomizeTab>(initialTab);

  const tabs: { id: ProfileCustomizeTab; label: string; count: number }[] = [
    { id: "avatar", label: "Avatar", count: avatarItems.length },
    ...(PLAYER_PROFILE_FRAMES_ENABLED
      ? [{ id: "frame" as const, label: "Marco", count: frameItems.length }]
      : []),
    { id: "banner", label: "Fondo", count: bannerItems.length },
  ];

  return (
    <section className="space-y-5">
      <div className="relative isolate min-h-[240px] overflow-hidden rounded-[2rem] bg-six-night shadow-six-pop sm:min-h-[280px]">
        <Image
          src={getProfileBannerUrl(selectedBanner)}
          alt="Vista previa del fondo"
          title="Vista previa del fondo"
          fill
          sizes="(min-width: 1024px) 1100px, 100vw"
          className="-z-20 object-cover"
        />
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-six-night via-six-night/40 to-transparent" />
        <span className="absolute left-4 top-4 rounded-full bg-white px-3 py-1 font-label text-[11px] text-six-night">
          Vista previa
        </span>
        <div className="flex min-h-[240px] items-end gap-5 p-5 sm:min-h-[280px] sm:gap-7 sm:p-8">
          <ProfileAvatarFrame
            avatarSrc={getAvatarUrl(selectedAvatar || userImage)}
            avatarAlt="Vista previa del avatar"
            avatarTitle="Vista previa del avatar"
            frameSrc={
              PLAYER_PROFILE_FRAMES_ENABLED && selectedFrame
                ? getProfileFrameUrl(selectedFrame)
                : undefined
            }
            className="!h-24 !w-24 sm:!h-32 sm:!w-32"
          />
          <div className="min-w-0 pb-1 text-white">
            <p className="break-all text-3xl font-extrabold leading-none tracking-[-0.05em] sm:text-5xl">
              {nickname || "Jugador"}
            </p>
            <p className="mt-2 text-sm text-white/80">{fullName}</p>
          </div>
        </div>
      </div>

      <div className="rounded-[2rem] bg-six-surface p-4 shadow-six-soft sm:p-6">
        <div
          role="tablist"
          aria-label="Qué quieres cambiar"
          className="flex flex-wrap gap-2"
        >
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={clsx(
                "inline-flex h-11 items-center gap-2 rounded-full px-5 text-sm font-bold transition",
                activeTab === tab.id
                  ? "bg-six-ink text-six-paper"
                  : "bg-six-ink/5 text-six-ink hover:bg-six-ink/10",
              )}
            >
              {tab.label}
              <span className="font-label text-[11px] opacity-70">
                {tab.count}
              </span>
            </button>
          ))}
        </div>

        <div className="mt-5 max-h-[30rem] overflow-y-auto pr-1 pt-1">
          {activeTab === "avatar" && (
            <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
              {avatarItems.map((avatar) => {
                const isSelected =
                  selectedAvatar === getAvatarValue(avatar.imageUrl);

                return (
                  <button
                    key={avatar.id}
                    type="button"
                    onClick={() => onSelectAvatar(avatar)}
                    title={`Elegir avatar ${avatar.name}`}
                    aria-pressed={isSelected}
                    className={optionClassName(isSelected)}
                  >
                    {isSelected && <SelectedMark />}
                    <Image
                      src={getAvatarUrl(avatar.imageUrl)}
                      alt={avatar.name}
                      width={220}
                      height={220}
                      className="aspect-square w-full rounded-xl object-cover"
                    />
                    <span className="mt-2 truncate px-1 text-xs font-bold">
                      {avatar.name}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {activeTab === "frame" && (
            <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
              <button
                type="button"
                onClick={() => onSelectFrame(null)}
                title="Quitar marco"
                aria-pressed={!selectedFrame}
                className={optionClassName(!selectedFrame)}
              >
                {!selectedFrame && <SelectedMark />}
                <span className="flex aspect-square w-full items-center justify-center rounded-xl bg-six-paper">
                  <IoPersonCircleOutline className="h-16 w-16 text-six-mut" />
                </span>
                <span className="mt-2 truncate px-1 text-xs font-bold">
                  Sin marco
                </span>
              </button>

              {frameItems.map((frame) => {
                const isSelected =
                  selectedFrame === getProfileFrameValue(frame.imageUrl);

                return (
                  <button
                    key={frame.id}
                    type="button"
                    onClick={() => onSelectFrame(frame)}
                    title={`Elegir marco ${frame.name}`}
                    aria-pressed={isSelected}
                    className={optionClassName(isSelected)}
                  >
                    {isSelected && <SelectedMark />}
                    <span className="flex aspect-square w-full items-center justify-center rounded-xl bg-six-paper">
                      <Image
                        src={getProfileFrameUrl(frame.imageUrl)}
                        alt={frame.name}
                        width={220}
                        height={220}
                        unoptimized
                        className="h-full w-full object-contain"
                      />
                    </span>
                    <span className="mt-2 truncate px-1 text-xs font-bold">
                      {frame.name}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {activeTab === "banner" && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {bannerItems.map((banner) => {
                const isSelected =
                  selectedBanner === getProfileBannerValue(banner.imageUrl);

                return (
                  <button
                    key={banner.id}
                    type="button"
                    onClick={() => onSelectBanner(banner)}
                    title={`Elegir fondo ${banner.name}`}
                    aria-pressed={isSelected}
                    className={optionClassName(isSelected)}
                  >
                    {isSelected && <SelectedMark />}
                    <Image
                      src={getProfileBannerUrl(banner.imageUrl)}
                      alt={banner.name}
                      width={600}
                      height={250}
                      className="aspect-[12/5] w-full rounded-xl object-cover"
                    />
                    <span className="mt-2 truncate px-1 text-xs font-bold">
                      {banner.name}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-six-ink/10 pt-5">
          <button
            type="button"
            onClick={onSave}
            disabled={!hasChanges}
            className="inline-flex h-11 items-center rounded-full bg-six-yel px-6 text-sm font-bold text-six-night shadow-six-btn transition hover:brightness-105 disabled:cursor-not-allowed disabled:bg-six-ink/10 disabled:text-six-mut disabled:shadow-none"
          >
            Guardar cambios
          </button>
          <button
            type="button"
            onClick={onCancel}
            disabled={!hasChanges}
            className="inline-flex h-11 items-center rounded-full px-5 text-sm font-bold text-six-ink ring-1 ring-six-ink/20 transition hover:bg-six-ink/10 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Descartar
          </button>
          <p className="text-sm text-six-mut" aria-live="polite">
            {hasChanges
              ? "Tienes cambios sin guardar."
              : "Elige un avatar o un fondo para verlo arriba."}
          </p>
        </div>
      </div>
    </section>
  );
};
