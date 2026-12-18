"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import clsx from "clsx";
import { IoCloseOutline, IoGiftOutline } from "react-icons/io5";
import type {
  PlayerBattlePassLevel,
  SyncedBattlePassReward,
} from "@/actions/battle-pass/player-battle-pass.action";
import { toAssetStorageUrl } from "@/utils/asset-path";

const BATTLE_PASS_PV_IMAGE = "/battle-pass/victory-points.png";

const rewardTypeLabels: Record<PlayerBattlePassLevel["rewardType"], string> = {
  AVATAR: "Avatar",
  BANNER: "Banner",
  PV: "PV",
  MANUAL: "Entrega en tienda",
};

const rewardLabel = (reward: SyncedBattlePassReward) => {
  if (reward.rewardType === "PV") {
    return `${reward.victoryPointsReward ?? 0} PV`;
  }

  if (reward.rewardType === "MANUAL") {
    return reward.manualRewardLabel ?? "Entrega en tienda";
  }

  return reward.rewardAvatar?.name ?? reward.title;
};

const getRewardImage = (reward: SyncedBattlePassReward) => {
  if (reward.rewardType === "PV") return BATTLE_PASS_PV_IMAGE;
  return reward.imageUrl || reward.rewardAvatar?.imageUrl || "";
};

type Props = {
  rewards: SyncedBattlePassReward[];
  eyebrow?: string;
  title?: string;
  description?: string;
  onClose: () => void;
};

export const BattlePassSyncedRewardsOverlay = ({
  rewards,
  eyebrow = "Recompensas entregadas",
  title = "Pase finalizado",
  description = "Se entregaron automaticamente las recompensas pendientes que habias desbloqueado.",
  onClose,
}: Props) => {
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const container = scrollRef.current;
    if (!container) return;

    const handleWheel = (event: globalThis.WheelEvent) => {
      const maxScrollLeft = container.scrollWidth - container.clientWidth;
      if (maxScrollLeft <= 0) return;

      const delta =
        Math.abs(event.deltaX) > Math.abs(event.deltaY)
          ? event.deltaX
          : event.deltaY;

      if (delta === 0) return;

      event.preventDefault();
      container.scrollLeft = Math.max(
        0,
        Math.min(maxScrollLeft, container.scrollLeft + delta),
      );
    };

    container.addEventListener("wheel", handleWheel, { passive: false });
    return () => container.removeEventListener("wheel", handleWheel);
  }, [rewards.length]);

  if (rewards.length === 0) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-0 z-[140] flex items-center justify-center bg-six-night/70 p-4 font-display backdrop-blur-sm"
    >
      <div className="relative w-full max-w-4xl overflow-hidden rounded-[2rem] bg-six-surface p-6 text-center text-six-ink shadow-six-pop sm:p-8">
        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar recompensas entregadas"
          className="absolute right-4 top-4 rounded-full bg-six-ink p-2 text-six-paper transition hover:scale-110"
        >
          <IoCloseOutline className="h-5 w-5" />
        </button>

        <p className="font-label text-xs text-six-mag">
          {eyebrow}
        </p>
        <h3 className="mt-2 text-4xl font-extrabold leading-none tracking-[-0.05em] sm:text-5xl">
          {title}
        </h3>
        <p className="mx-auto mt-3 max-w-xl text-sm text-six-mut">
          {description}
        </p>

        <div
          ref={scrollRef}
          className="mt-6 flex gap-4 overflow-x-auto overflow-y-hidden pb-2 pt-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {rewards.map((reward) => {
            const image = getRewardImage(reward);

            return (
              <article
                key={reward.id}
                className="grid w-40 shrink-0 justify-items-center rounded-3xl bg-six-ink/5 p-3 text-center"
              >
                <div
                  className={clsx(
                    "relative flex h-24 w-24 items-center justify-center overflow-hidden bg-six-paper",
                    reward.rewardType === "AVATAR"
                      ? "rounded-full"
                      : reward.rewardType === "BANNER"
                        ? "w-full rounded-xl"
                        : "rounded-xl",
                  )}
                >
                  {image ? (
                    <Image
                      src={toAssetStorageUrl(image)}
                      alt={rewardLabel(reward)}
                      fill
                      sizes="160px"
                      className={clsx(
                        reward.rewardType === "PV"
                          ? "object-contain p-2"
                          : "object-cover object-center",
                      )}
                    />
                  ) : (
                    <IoGiftOutline className="h-10 w-10 text-six-mag" />
                  )}
                </div>
                <p className="mt-3 font-label text-[11px] text-six-mut">
                  Nivel {reward.levelNumber}
                </p>
                <h4 className="mt-1 line-clamp-2 min-h-10 text-sm font-bold leading-5">
                  {rewardLabel(reward)}
                </h4>
                <span className="mt-2 rounded-full bg-six-yel px-3 py-1 text-[11px] font-bold text-six-night">
                  {rewardTypeLabels[reward.rewardType]}
                </span>
              </article>
            );
          })}
        </div>
      </div>
    </div>
  );
};
