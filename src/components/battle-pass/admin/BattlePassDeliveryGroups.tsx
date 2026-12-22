"use client";

import Image from "next/image";
import { useEffect, useMemo, useState } from "react";
import clsx from "clsx";
import {
  IoCheckmarkCircleOutline,
  IoGiftOutline,
} from "react-icons/io5";
import type { PendingBattlePassDelivery } from "@/actions/battle-pass/admin-battle-pass.action";
import {
  AdminModal,
  modalPrimaryButtonClass,
  modalSecondaryButtonClass,
} from "@/components/admin/ui/AdminModal";
import { adminCardClass } from "@/components/admin/ui/admin-styles";
import { useBodyScrollLock } from "@/hooks/useBodyScrollLock";
import { toAssetStorageUrl } from "@/utils/asset-path";

type Props = {
  claims: PendingBattlePassDelivery[];
  emptyMessage?: string;
  pageSize?: number;
  onDeliverClaims: (userId: string, levelIds: string[]) => Promise<void>;
};

type ClaimGroup = {
  user: PendingBattlePassDelivery["user"];
  claims: PendingBattlePassDelivery[];
};

const formatDate = (value: string) =>
  new Intl.DateTimeFormat("es-CO", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(value));

const getRewardName = (claim: PendingBattlePassDelivery) =>
  claim.level.manualRewardLabel || claim.level.title;

const getRewardImage = (claim: PendingBattlePassDelivery) =>
  claim.level.imageUrl || claim.rewardAvatar?.imageUrl || "";

export const BattlePassDeliveryGroups = ({
  claims,
  emptyMessage = "No hay entregas en tienda pendientes.",
  pageSize = 6,
  onDeliverClaims,
}: Props) => {
  const [activeGroup, setActiveGroup] = useState<ClaimGroup | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [page, setPage] = useState(1);

  useBodyScrollLock(Boolean(activeGroup));

  const groups = useMemo(() => {
    const grouped = new Map<string, ClaimGroup>();

    for (const claim of claims) {
      const key = claim.user.id;
      const current = grouped.get(key);

      if (current) {
        current.claims.push(claim);
      } else {
        grouped.set(key, {
          user: claim.user,
          claims: [claim],
        });
      }
    }

    return Array.from(grouped.values()).sort((a, b) => {
      const nameA = a.user.nickname || a.user.email || "";
      const nameB = b.user.nickname || b.user.email || "";
      return nameA.localeCompare(nameB);
    });
  }, [claims]);

  const pageCount = Math.max(1, Math.ceil(groups.length / pageSize));
  const visibleGroups = groups.slice((page - 1) * pageSize, page * pageSize);

  useEffect(() => {
    setPage(1);
  }, [groups.length, pageSize]);

  useEffect(() => {
    if (page > pageCount) {
      setPage(pageCount);
    }
  }, [page, pageCount]);

  const openGroup = (group: ClaimGroup) => {
    setActiveGroup(group);
    setSelectedIds(group.claims.map((claim) => claim.level.id));
  };

  const closeGroup = () => {
    if (isSubmitting) return;
    setActiveGroup(null);
    setSelectedIds([]);
  };

  const toggleClaim = (claimId: string) => {
    setSelectedIds((current) =>
      current.includes(claimId)
        ? current.filter((id) => id !== claimId)
        : [...current, claimId],
    );
  };

  const deliverSelected = async () => {
    if (!activeGroup || selectedIds.length === 0 || isSubmitting) return;

    setIsSubmitting(true);
    try {
      await onDeliverClaims(activeGroup.user.id, selectedIds);
      setActiveGroup(null);
      setSelectedIds([]);
    } catch {
      return;
    } finally {
      setIsSubmitting(false);
    }
  };

  if (groups.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-slate-300 p-5 text-center text-sm text-six-mut dark:border-tournament-dark-border">
        {emptyMessage}
      </div>
    );
  }

  return (
    <>
      <div className="grid gap-3">
        {visibleGroups.map((group) => {
          const displayName =
            group.user.nickname || group.user.email || "Jugador sin nombre";
          const fullName =
            [group.user.name, group.user.lastname].filter(Boolean).join(" ") ||
            group.user.email ||
            "-";

          return (
            <article
              key={group.user.id}
              className={clsx(adminCardClass, "p-4")}
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <h3 className="truncate text-sm font-semibold text-six-ink">
                    {displayName}
                  </h3>
                  <p className="truncate text-xs text-six-mut">
                    {fullName}
                  </p>
                  {Array.from(new Map(group.claims.map((claim) => [claim.battlePass.id, claim])).values()).map((claim) => (
                    <p key={claim.battlePass.id} className="mt-1 text-xs text-six-mut">
                      {claim.battlePass.title} · T{claim.battlePass.seasonNumber} · Nivel {claim.progress} de {claim.maxLevel}
                    </p>
                  ))}
                  <p className="mt-1 text-xs font-medium text-six-ink">
                    {group.claims.length} recompensa
                    {group.claims.length === 1 ? "" : "s"} pendiente
                    {group.claims.length === 1 ? "" : "s"}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => openGroup(group)}
                  className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-lg bg-six-vio px-3 text-sm font-semibold text-white transition hover:bg-six-vio/90"
                >
                  <IoCheckmarkCircleOutline className="h-4 w-4" />
                  Entregar
                </button>
              </div>

              <div className="mt-4 grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
                {group.claims.slice(0, 6).map((claim) => (
                  <div
                    key={claim.level.id}
                    className="flex min-w-0 items-center gap-2 rounded-lg bg-six-paper p-2 text-xs text-six-mut"
                  >
                    <RewardImage claim={claim} />
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-six-ink">
                        {getRewardName(claim)}
                      </p>
                      <p className="truncate">
                        Nivel {claim.level.levelNumber} -{" "}
                        {claim.battlePass.title}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </article>
          );
        })}
      </div>

      {pageCount > 1 && (
        <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-six-mut">
            Página {page} de {pageCount}
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPage((current) => Math.max(1, current - 1))}
              disabled={page === 1}
              className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-bold text-six-ink transition hover:border-six-vio hover:text-six-vio disabled:cursor-not-allowed disabled:opacity-50 dark:hover:text-white dark:border-tournament-dark-border"
            >
              Anterior
            </button>
            <button
              type="button"
              onClick={() =>
                setPage((current) => Math.min(pageCount, current + 1))
              }
              disabled={page === pageCount}
              className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-bold text-six-ink transition hover:border-six-vio hover:text-six-vio disabled:cursor-not-allowed disabled:opacity-50 dark:hover:text-white dark:border-tournament-dark-border"
            >
              Siguiente
            </button>
          </div>
        </div>
      )}

      {activeGroup && (
        <AdminModal
          eyebrow="Entrega en tienda"
          title={`Entregar a ${activeGroup.user.nickname || activeGroup.user.email || "jugador"}`}
          description="Marca solo los premios que le entregas ahora. Los demás siguen pendientes."
          closeLabel="Cerrar entrega"
          size="lg"
          onClose={closeGroup}
          footer={
            <>
              <button
                type="button"
                onClick={closeGroup}
                disabled={isSubmitting}
                className={modalSecondaryButtonClass}
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => void deliverSelected()}
                disabled={selectedIds.length === 0 || isSubmitting}
                className={modalPrimaryButtonClass}
              >
                {selectedIds.length === 0
                  ? "Marcar como entregados"
                  : `Marcar ${selectedIds.length} como entregado${selectedIds.length === 1 ? "" : "s"}`}
              </button>
            </>
          }
        >
          <div className="space-y-2">
          {activeGroup.claims.map((claim) => {
            const checked = selectedIds.includes(claim.level.id);

            return (
              <label
                key={claim.level.id}
                className={clsx(
                  "grid cursor-pointer grid-cols-[auto_52px_minmax(0,1fr)] items-center gap-3 rounded-xl border p-3 transition",
                  checked
                    ? "border-six-vio bg-six-vio/5"
                    : "border-slate-200 bg-six-surface dark:border-tournament-dark-border",
                )}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => toggleClaim(claim.level.id)}
                  className="h-4 w-4 accent-six-vio"
                />
                <RewardImage claim={claim} size="large" />
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-six-ink">
                    {getRewardName(claim)}
                  </p>
                  <p className="mt-1 text-xs text-six-mut">
                    Nivel {claim.level.levelNumber} -{" "}
                    {claim.battlePass.title} T
                    {claim.battlePass.seasonNumber}
                  </p>
                  <p className="mt-1 text-xs text-six-mut">
                    {claim.claimedAt ? `Reclamado el ${formatDate(claim.claimedAt)}` : "Disponible por nivel alcanzado"}
                  </p>
                </div>
              </label>
            );
          })}
          </div>
        </AdminModal>
      )}
    </>
  );
};

const RewardImage = ({
  claim,
  size = "normal",
}: {
  claim: PendingBattlePassDelivery;
  size?: "normal" | "large";
}) => {
  const image = getRewardImage(claim);
  const boxClassName = size === "large" ? "h-12 w-12" : "h-10 w-10";

  return (
    <span
      className={clsx(
        "relative flex shrink-0 items-center justify-center overflow-hidden rounded-lg bg-six-paper",
        boxClassName,
      )}
    >
      {image ? (
        <Image
          src={toAssetStorageUrl(image)}
          alt={getRewardName(claim)}
          fill
          sizes={size === "large" ? "48px" : "40px"}
          className="object-cover object-center"
        />
      ) : (
        <IoGiftOutline className="h-5 w-5 text-six-vio" />
      )}
    </span>
  );
};
