"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import clsx from "clsx";
import {
  IoArrowBackOutline,
  IoCheckmarkCircleOutline,
  IoGiftOutline,
  IoLockClosedOutline,
  IoSparklesOutline,
  IoStarOutline,
  IoTicketOutline,
} from "react-icons/io5";
import {
  claimAllBattlePassRewardsAction,
  claimBattlePassRewardAction,
  syncEndedBattlePassRewardsAction,
  type ClaimBattlePassRewardResult,
  type PlayerBattlePassData,
  type PlayerBattlePassLevel,
  type SyncedBattlePassReward,
} from "@/actions/battle-pass/player-battle-pass.action";
import { BattlePassSyncedRewardsOverlay } from "@/components/battle-pass/BattlePassSyncedRewardsOverlay";
import { useToastStore, useUIStore } from "@/store";
import { toAssetStorageUrl } from "@/utils/asset-path";
import { SixTag } from "@/components/ui/six/SixTag";

type Props = {
  initialData: PlayerBattlePassData | null;
  onClaim?: (result: ClaimBattlePassRewardResult) => void;
  showBackLink?: boolean;
  variant?: "dedicated" | "embedded";
  enableClaims?: boolean;
  runAutoSync?: boolean;
};

const BATTLE_PASS_PV_IMAGE = "/battle-pass/victory-points.png";

const formatNumber = (value: number) =>
  new Intl.NumberFormat("es-CO").format(value);

const rewardTypeLabels: Record<PlayerBattlePassLevel["rewardType"], string> = {
  AVATAR: "Avatar",
  BANNER: "Banner",
  PV: "PV",
  MANUAL: "Entrega en tienda",
};

const rewardLabel = (level: PlayerBattlePassLevel) => {
  if (level.rewardType === "PV") {
    return `${level.victoryPointsReward ?? 0} PV`;
  }

  if (level.rewardType === "MANUAL") {
    return level.manualRewardLabel ?? "Entrega en tienda";
  }

  return level.rewardAvatar?.name ?? level.title;
};

const getRewardImage = (level: PlayerBattlePassLevel) => {
  if (level.rewardType === "PV") return BATTLE_PASS_PV_IMAGE;
  return level.imageUrl || level.rewardAvatar?.imageUrl || "";
};

const getCappedProgress = (data: PlayerBattlePassData | null) =>
  data && data.maxLevel > 0
    ? Math.min(Math.max(0, data.progress), data.maxLevel)
    : 0;

type RewardOverlayState = {
  rewards: SyncedBattlePassReward[];
  eyebrow: string;
  title: string;
  description: string;
};

const getStatusIcon = (level: PlayerBattlePassLevel) => {
  if (level.claimed) return IoCheckmarkCircleOutline;
  if (level.unlocked) return IoGiftOutline;
  return IoLockClosedOutline;
};

const getFrameClassName = (level: PlayerBattlePassLevel, selected = false) =>
  clsx(
    "relative bg-white/10 transition duration-200",
    selected
      ? "scale-105 ring-4 ring-six-yel"
      : "ring-1 ring-white/15 group-hover:ring-white/50",
    !level.unlocked && !selected && "opacity-60",
  );

const getBadgeClassName = (level: PlayerBattlePassLevel) =>
  clsx(
    "inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-label text-xs",
    level.rewardType === "PV"
      ? "bg-six-yel text-six-night"
      : "bg-white text-six-night",
  );

export const ProfileBattlePassSection = ({
  initialData,
  onClaim,
  showBackLink = false,
  variant = "dedicated",
  enableClaims = true,
  runAutoSync = true,
}: Props) => {
  const [data, setData] = useState(initialData);
  const [fixedLevelId, setFixedLevelId] = useState<string | null>(() => {
    const levels = initialData?.levels ?? [];
    const initialProgress = getCappedProgress(initialData);
    return (
      levels.find((level) => level.levelNumber === initialProgress)?.id ??
      levels.find((level) => !level.claimed && level.unlocked)?.id ??
      levels[0]?.id ??
      null
    );
  });
  const activeLevelRef = useRef<HTMLButtonElement | null>(null);
  const timelineScrollRef = useRef<HTMLDivElement | null>(null);
  const [claimedRewardLevel, setClaimedRewardLevel] =
    useState<PlayerBattlePassLevel | null>(null);
  const [rewardOverlay, setRewardOverlay] = useState<RewardOverlayState>({
    rewards: [],
    eyebrow: "Recompensas entregadas",
    title: "Pase finalizado",
    description:
      "Se entregaron automaticamente las recompensas pendientes que habias desbloqueado.",
  });
  const showLoading = useUIStore((state) => state.showLoading);
  const hideLoading = useUIStore((state) => state.hideLoading);
  const showToast = useToastStore((state) => state.showToast);

  useEffect(() => {
    setData(initialData);
  }, [initialData]);

  useEffect(() => {
    if (!runAutoSync) return;

    let isMounted = true;

    syncEndedBattlePassRewardsAction()
      .then((result) => {
        if (!isMounted) return;
        if (result.awardedPv > 0) {
          setData((current) =>
            current
              ? {
                  ...current,
                  victoryPoints: current.victoryPoints + result.awardedPv,
                }
              : current,
          );
        }
        if (result.rewards.length > 0) {
          setRewardOverlay({
            rewards: result.rewards,
            eyebrow: "Recompensas entregadas",
            title: "Pase finalizado",
            description:
              "Se entregaron automaticamente las recompensas pendientes que habias desbloqueado.",
          });
        }
      })
      .catch(() => undefined);

    return () => {
      isMounted = false;
    };
  }, [runAutoSync]);

  useEffect(() => {
    if (variant !== "dedicated") return;

    document.body.classList.toggle(
      "has-active-battle-pass-view",
      Boolean(data),
    );

    return () => {
      document.body.classList.remove("has-active-battle-pass-view");
    };
  }, [data, variant]);

  useEffect(() => {
    const levels = data?.levels ?? [];
    if (levels.length === 0) {
      setFixedLevelId(null);
      return;
    }

    const stillExists = levels.some((level) => level.id === fixedLevelId);
    if (stillExists) return;
    const cappedProgress = getCappedProgress(data);

    setFixedLevelId(
      levels.find((level) => level.levelNumber === cappedProgress)?.id ??
        levels.find((level) => !level.claimed && level.unlocked)?.id ??
        levels[0]?.id ??
        null,
    );
  }, [data, fixedLevelId]);

  useEffect(() => {
    activeLevelRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "nearest",
      inline: "center",
    });
  }, [data?.progress, data?.levels.length]);

  useEffect(() => {
    if (!claimedRewardLevel) return;

    const timeoutId = window.setTimeout(() => {
      setClaimedRewardLevel(null);
    }, 2600);

    return () => window.clearTimeout(timeoutId);
  }, [claimedRewardLevel]);

  useEffect(() => {
    const container = timelineScrollRef.current;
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
      event.stopPropagation();
      container.scrollLeft = Math.max(
        0,
        Math.min(maxScrollLeft, container.scrollLeft + delta),
      );
    };

    container.addEventListener("wheel", handleWheel, { passive: false });
    return () => container.removeEventListener("wheel", handleWheel);
  }, [data?.levels.length]);

  const selectedLevel = useMemo(() => {
    const levels = data?.levels ?? [];
    return (
      levels.find((level) => level.id === fixedLevelId) ?? levels[0] ?? null
    );
  }, [data, fixedLevelId]);
  const claimableLevels = useMemo(
    () =>
      data?.levels.filter((level) => level.rewardType !== "MANUAL" && level.unlocked && !level.claimed) ?? [],
    [data],
  );

  const cappedProgress = getCappedProgress(data);
  const progressPercent =
    data && data.maxLevel > 0
      ? Math.min(100, Math.round((cappedProgress / data.maxLevel) * 100))
      : 0;
  const currentLevelNumber =
    data && data.maxLevel > 0
      ? Math.min(Math.max(1, cappedProgress), data.maxLevel)
      : 0;

  const backgroundImage = data?.backgroundImageUrl
    ? toAssetStorageUrl(data.backgroundImageUrl)
    : "";

  const completeClaim = async (level: PlayerBattlePassLevel) => {
    try {
      showLoading("Reclamando recompensa...");
      const result = await claimBattlePassRewardAction({
        levelId: level.id,
      });

      setData((current) => {
        if (!current) return current;
        return {
          ...current,
          victoryPoints: result.victoryPoints,
          levels: current.levels.map((item) =>
            item.id === result.levelId
              ? {
                  ...item,
                  claimed: true,
                  claimStatus: result.claimStatus,
                }
              : item,
          ),
        };
      });
      onClaim?.(result);
      setFixedLevelId(result.levelId);
      setClaimedRewardLevel({
        ...level,
        claimed: true,
        claimStatus: result.claimStatus,
      });
      showToast(
        result.claimStatus === "PENDING_FULFILLMENT"
          ? "Recompensa registrada para entrega en tienda."
          : "Recompensa reclamada correctamente.",
        "success",
      );
      return true;
    } catch (error) {
      showToast(
        error instanceof Error
          ? error.message
          : "No se pudo reclamar la recompensa.",
        "error",
      );
      return false;
    } finally {
      hideLoading();
    }
  };

  const handleClaimAll = async () => {
    if (!enableClaims || claimableLevels.length === 0) return;

    try {
      showLoading("Reclamando recompensas...");
      const result = await claimAllBattlePassRewardsAction();
      const rewardByLevelId = new Map(
        result.rewards.map((reward) => [reward.id, reward]),
      );

      setData((current) => {
        if (!current) return current;

        return {
          ...current,
          victoryPoints: result.victoryPoints,
          levels: current.levels.map((level) => {
            const claimedReward = rewardByLevelId.get(level.id);
            if (!claimedReward) return level;

            return {
              ...level,
              claimed: true,
              claimStatus: claimedReward.claimStatus,
            };
          }),
        };
      });

      const lastReward = result.rewards.at(-1);
      if (lastReward) {
        setFixedLevelId(lastReward.id);
      }

      setRewardOverlay({
        rewards: result.rewards,
        eyebrow: "Recompensas obtenidas",
        title: "Reclamo completado",
        description:
          "Estas recompensas ya quedaron registradas en tu cuenta. Las entregas en tienda quedan pendientes para el evento final.",
      });
      showToast("Recompensas reclamadas correctamente.", "success");
    } catch (error) {
      showToast(
        error instanceof Error
          ? error.message
          : "No se pudieron reclamar las recompensas.",
        "error",
      );
    } finally {
      hideLoading();
    }
  };

  const handleClaim = (level: PlayerBattlePassLevel) => {
    if (!enableClaims || !level.unlocked || level.claimed || level.rewardType === "MANUAL") return;
    void completeClaim(level);
  };

  if (!data) {
    return (
      <>
        <div className="flex min-h-[calc(100dvh-72px)] items-center justify-center px-4 py-10">
          <section className="w-full max-w-2xl rounded-[2rem] bg-six-surface p-10 text-center font-display shadow-six-soft">
            <IoTicketOutline className="mx-auto h-10 w-10 text-six-mag" />
            <h3 className="mt-4 text-3xl font-extrabold tracking-[-0.04em] text-six-ink">
              No hay pase activo
            </h3>
            <p className="mx-auto mt-2 max-w-xl text-sm text-six-mut">
              Cuando se active un pase de batalla, aquí verás tu progreso por
              torneos finalizados.
            </p>
          </section>
        </div>
        <BattlePassSyncedRewardsOverlay
          rewards={rewardOverlay.rewards}
          eyebrow={rewardOverlay.eyebrow}
          title={rewardOverlay.title}
          description={rewardOverlay.description}
          onClose={() =>
            setRewardOverlay((current) => ({ ...current, rewards: [] }))
          }
        />
      </>
    );
  }

  if (data.levels.length === 0) {
    return (
      <>
        <section className="rounded-2xl border border-dashed border-six-ink/10 bg-six-surface p-8 text-center shadow-six-soft">
          <IoSparklesOutline className="mx-auto h-10 w-10 text-six-mag" />
          <h3 className="mt-4 text-xl font-semibold text-six-ink">
            Pase en preparación
          </h3>
          <p className="mx-auto mt-2 max-w-xl text-sm text-six-mut">
            El pase ya está activo, pero todavía no tiene niveles.
          </p>
        </section>
        <BattlePassSyncedRewardsOverlay
          rewards={rewardOverlay.rewards}
          eyebrow={rewardOverlay.eyebrow}
          title={rewardOverlay.title}
          description={rewardOverlay.description}
          onClose={() =>
            setRewardOverlay((current) => ({ ...current, rewards: [] }))
          }
        />
      </>
    );
  }

  const selectedImage = selectedLevel ? getRewardImage(selectedLevel) : "";
  const SelectedStatusIcon = selectedLevel
    ? getStatusIcon(selectedLevel)
    : IoLockClosedOutline;

  return (
    <section
      className={clsx(
        "relative isolate overflow-hidden bg-six-night font-display text-white",
        variant === "dedicated"
          ? "min-h-[calc(100dvh-72px)]"
          : "min-h-[calc(100dvh-72px)]",
      )}
    >
      {backgroundImage ? (
        <Image
          src={backgroundImage}
          alt=""
          fill
          sizes="(min-width: 1024px) 1100px, 100vw"
          priority
          className="-z-20 object-cover"
        />
      ) : (
        <div className="absolute inset-0 -z-20 bg-six-pulse opacity-40" />
      )}
      <div className="absolute inset-0 -z-10 bg-gradient-to-b from-six-night/40 via-six-night/75 to-six-night" />
      
      <div className="flex min-h-[calc(100dvh-72px)] flex-col px-4 pb-4 pt-3 sm:px-6 lg:px-10 lg:pb-5 lg:pt-4">
        <div className="flex shrink-0 items-start justify-between gap-4">
          {showBackLink ? (
            <Link
              href="/perfil"
              className="inline-flex h-10 items-center gap-2 rounded-full bg-white px-4 text-sm font-bold text-six-night transition hover:-translate-y-0.5"
            >
              <IoArrowBackOutline className="h-4 w-4" />
              Volver al perfil
            </Link>
          ) : (
            <span aria-hidden="true" />
          )}

          <div className="flex max-w-sm items-center justify-end gap-3">
            <p className="max-w-[9rem] text-right text-xs leading-4 text-white/70 sm:max-w-[18rem]">
              Estos puntos servirán para reclamar recompensas en el torneo
              nacional.
            </p>
            <div className="inline-flex w-fit items-center gap-2 rounded-full bg-six-yel py-1.5 pl-2 pr-4 text-six-night">
              <span className="relative h-[35px] w-[35px]">
                <Image
                  src={BATTLE_PASS_PV_IMAGE}
                  alt="PV"
                  fill
                  sizes="35px"
                  className="object-contain"
                />
              </span>
              <span className="text-2xl font-extrabold tracking-[-0.04em]">
                {formatNumber(data.victoryPoints)}
              </span>
            </div>
          </div>
        </div>

        {selectedLevel && (
          <section className="grid flex-1 gap-6 py-6 lg:grid-cols-[minmax(240px,0.9fr)_minmax(320px,1fr)_minmax(260px,0.85fr)] lg:items-center lg:gap-8 lg:py-8">
            <div className="min-w-0 self-center lg:pl-4 xl:pl-8">
              <SixTag tone="yellow">Temporada {data.seasonNumber}</SixTag>
              <h2 className="mt-3 text-4xl font-extrabold leading-[0.9] tracking-[-0.05em] text-white sm:text-5xl lg:text-6xl">
                {data.title}
              </h2>
              {data.description && (
                <p className="mt-3 max-w-3xl text-sm leading-5 text-white/75 lg:line-clamp-2">
                  {data.description}
                </p>
              )}
              <div className="mt-5 max-w-[16rem]">
                <div className="flex items-end gap-2">
                  <span className="text-3xl font-extrabold leading-none tracking-[-0.04em] text-white">
                    Nivel {currentLevelNumber}
                  </span>
                  <span className="font-label text-sm text-six-yel">
                    {formatNumber(cappedProgress)}
                  </span>
                  <span className="font-label text-sm text-white/60">
                    / {formatNumber(data.maxLevel)}
                  </span>
                </div>
                <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-white/15">
                  <div
                    className="h-full rounded-full bg-six-yel"
                    style={{ width: `${progressPercent}%` }}
                  />
                </div>
                {enableClaims && (
                  <button
                    type="button"
                    onClick={handleClaimAll}
                    disabled={claimableLevels.length === 0}
                    className={clsx(
                      "mt-4 inline-flex h-11 w-full items-center justify-center gap-2 rounded-full px-5 text-sm font-bold transition",
                      claimableLevels.length > 0
                        ? "bg-six-yel text-six-night shadow-six-btn hover:brightness-105"
                        : "cursor-not-allowed bg-white/10 text-white/50",
                    )}
                  >
                    <IoSparklesOutline className="h-4 w-4" />
                    Reclamar todo
                    {claimableLevels.length > 0 && (
                      <span className="rounded-full bg-six-night px-2 py-0.5 text-xs text-white">
                        {claimableLevels.length}
                      </span>
                    )}
                  </button>
                )}
              </div>
            </div>

            <div className="relative flex min-h-[230px] w-full items-center justify-center sm:min-h-[280px]">
              <div
                className={clsx(
                  "relative overflow-hidden",
                  selectedLevel.rewardType === "BANNER"
                    ? "h-44 w-full max-w-[520px] rounded-[2rem] shadow-six-pop ring-4 ring-white sm:h-56 lg:h-52"
                    : selectedLevel.rewardType === "AVATAR"
                      ? "h-56 w-56 rounded-full shadow-six-pop ring-4 ring-white sm:h-72 sm:w-72 lg:h-64 lg:w-64"
                      : "h-56 w-56 sm:h-72 sm:w-72 lg:h-64 lg:w-64",
                )}
              >
                {selectedImage ? (
                  <Image
                    src={toAssetStorageUrl(selectedImage)}
                    alt={rewardLabel(selectedLevel)}
                    fill
                    sizes={
                      selectedLevel.rewardType === "BANNER" ? "520px" : "288px"
                    }
                    className={clsx(
                      selectedLevel.rewardType === "BANNER"
                        ? "rounded-[2rem] object-cover object-center"
                        : selectedLevel.rewardType === "AVATAR"
                          ? "rounded-full object-cover object-center"
                          : selectedLevel.rewardType === "PV"
                            ? "object-contain"
                            : "rounded-2xl object-contain",
                    )}
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center">
                    <IoGiftOutline className="h-24 w-24 text-white/70" />
                  </div>
                )}
              </div>
            </div>

            <div className="min-w-0 self-center text-center lg:pr-4 lg:text-left xl:pr-8">
              <h3 className="text-4xl font-extrabold leading-[0.9] tracking-[-0.05em] text-white sm:text-6xl">
                {rewardLabel(selectedLevel)}
              </h3>
              <div className="mt-3 flex justify-center lg:justify-start">
                <span className={getBadgeClassName(selectedLevel)}>
                  {rewardTypeLabels[selectedLevel.rewardType]}
                </span>
              </div>
              {selectedLevel.description && (
                <p className="mt-4 max-w-md text-sm leading-6 text-white/75">
                  {selectedLevel.description}
                </p>
              )}

              {selectedLevel.rewardType === "MANUAL" ? (
                <div className="mt-6 w-full max-w-xs rounded-full bg-white/10 px-5 py-3 text-center text-sm font-bold text-white ring-1 ring-white/25" role="status">
                  {selectedLevel.claimStatus === "FULFILLED"
                    ? "Entregada"
                    : selectedLevel.claimStatus === "PENDING_FULFILLMENT"
                      ? "Pendiente de entrega"
                      : "Bloqueada"}
                </div>
              ) : enableClaims ? (
                <button
                  type="button"
                  onClick={() => handleClaim(selectedLevel)}
                  disabled={!selectedLevel.unlocked || selectedLevel.claimed}
                  className={clsx(
                    "mt-6 inline-flex h-12 w-full max-w-xs items-center justify-center gap-2 rounded-full px-6 text-sm font-bold transition",
                    selectedLevel.claimed
                      ? "cursor-default bg-white/10 text-white ring-1 ring-white/25"
                      : selectedLevel.unlocked
                        ? "bg-six-yel text-six-night shadow-six-btn hover:brightness-105"
                        : "cursor-not-allowed bg-white/10 text-white/50",
                  )}
                >
                  <SelectedStatusIcon className="h-5 w-5" />
                  {selectedLevel.claimed
                    ? "Reclamada"
                    : selectedLevel.unlocked
                      ? "Reclamar"
                      : "Bloqueada"}
                </button>
              ) : (
                <Link
                  href="/perfil/pase-batalla"
                  className="mt-6 inline-flex h-12 w-full max-w-xs items-center justify-center gap-2 rounded-full bg-six-yel px-6 text-sm font-bold text-six-night shadow-six-btn transition hover:brightness-105"
                >
                  <IoGiftOutline className="h-5 w-5" />
                  Ver pase
                </Link>
              )}
            </div>
          </section>
        )}

        <section className="shrink-0 rounded-[2rem] bg-white/5 px-0 py-3 ring-1 ring-white/10 lg:px-4">
          <div className="relative block">
            <div
              ref={timelineScrollRef}
              className="w-full min-w-0 overflow-x-auto overflow-y-hidden pb-3 pt-1 scroll-smooth"
            >
              <div className="relative flex min-w-full w-max items-start justify-center gap-6 px-6 sm:gap-8 sm:px-8 md:gap-9">
                <div className="pointer-events-none absolute left-10 right-10 top-[104px] h-1.5 overflow-hidden rounded-full bg-white/15 md:left-12 md:right-12 md:top-[124px] md:h-2">
                  <div
                    className="h-full rounded-full bg-six-yel"
                    style={{ width: `${progressPercent}%` }}
                  />
                </div>
                {data.levels.map((level) => {
                  const image = getRewardImage(level);
                  const isSelected = selectedLevel?.id === level.id;
                  const isProgressLevel =
                    level.levelNumber === currentLevelNumber;
                  const StatusIcon = getStatusIcon(level);

                  return (
                    <button
                      key={level.id}
                      ref={isProgressLevel ? activeLevelRef : undefined}
                      type="button"
                      onClick={() => setFixedLevelId(level.id)}
                      onMouseEnter={() => setFixedLevelId(level.id)}
                      className="group grid w-[104px] shrink-0 justify-items-center pb-4 text-center outline-none md:w-[125px]"
                    >
                      <span
                        className={clsx(
                          getFrameClassName(level, isSelected),
                          "flex h-[82px] w-[82px] items-center justify-center rounded-2xl md:h-[100px] md:w-[100px]",
                        )}
                      >
                        {image ? (
                          <Image
                            src={toAssetStorageUrl(image)}
                            alt={rewardLabel(level)}
                            width={96}
                            height={96}
                            className={clsx(
                              "h-full w-full",
                              level.rewardType === "PV"
                                ? "object-contain p-2"
                                : "rounded-[inherit] object-cover object-center",
                            )}
                          />
                        ) : (
                          <IoStarOutline className="h-8 w-8 text-white/70" />
                        )}
                        {level.claimed && (
                          <span className="absolute -right-1.5 -top-1.5 rounded-full bg-six-grn p-1 text-six-night">
                            <IoCheckmarkCircleOutline className="h-3.5 w-3.5 md:h-4 md:w-4" />
                          </span>
                        )}
                        {!level.claimed && level.unlocked && (
                          <span className="absolute -right-1.5 -top-1.5 rounded-full bg-six-yel p-1 text-six-night motion-safe:animate-bounce">
                            <IoGiftOutline className="h-3.5 w-3.5 md:h-4 md:w-4" />
                          </span>
                        )}
                        {!level.claimed && !level.unlocked && (
                          <span className="absolute -bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-six-night p-1.5 text-white/70 ring-1 ring-white/25">
                            <StatusIcon className="h-3.5 w-3.5 md:h-4 md:w-4" />
                          </span>
                        )}
                      </span>
                      <span
                        className={clsx(
                          "mt-8 rounded-full px-2.5 py-0.5 font-label text-xs md:mt-9 md:text-sm",
                          isSelected
                            ? "bg-six-yel text-six-night"
                            : "bg-white/10 text-white/70",
                        )}
                      >
                        {level.levelNumber}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </section>
      </div>

      {claimedRewardLevel && (
        <div
          role="status"
          aria-live="polite"
          className="fixed inset-0 z-[120] flex items-center justify-center bg-black/65 p-6 backdrop-blur-sm"
        >
          <div className="w-full max-w-xs rounded-[2rem] bg-six-surface p-6 text-center font-display text-six-ink shadow-six-pop">
            <div className="mx-auto flex h-28 w-28 animate-bounce items-center justify-center">
              {getRewardImage(claimedRewardLevel) ? (
                <div className="relative h-28 w-28">
                  <Image
                    src={toAssetStorageUrl(getRewardImage(claimedRewardLevel))}
                    alt={rewardLabel(claimedRewardLevel)}
                    fill
                    sizes="112px"
                    className={clsx(
                      claimedRewardLevel.rewardType === "PV"
                        ? "object-contain"
                        : "rounded-2xl object-cover object-center",
                    )}
                  />
                </div>
              ) : (
                <IoGiftOutline className="h-20 w-20 text-six-mag" />
              )}
            </div>
            <p className="mt-4 font-label text-xs text-six-mag">
              Recompensa obtenida
            </p>
            <h3 className="mt-2 text-4xl font-extrabold leading-none tracking-[-0.04em]">
              {rewardLabel(claimedRewardLevel)}
            </h3>
            <p className="mt-2 text-sm text-six-mut">
              {claimedRewardLevel.claimStatus === "PENDING_FULFILLMENT"
                ? "Registrada para entrega en tienda."
                : "Ya puedes usarla en tu perfil."}
            </p>
          </div>
        </div>
      )}
      <BattlePassSyncedRewardsOverlay
        rewards={rewardOverlay.rewards}
        eyebrow={rewardOverlay.eyebrow}
        title={rewardOverlay.title}
        description={rewardOverlay.description}
        onClose={() =>
          setRewardOverlay((current) => ({ ...current, rewards: [] }))
        }
      />
    </section>
  );
};
