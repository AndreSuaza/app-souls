"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import clsx from "clsx";
import {
  IoAddOutline,
  IoArrowForwardOutline,
  IoRemoveOutline,
} from "react-icons/io5";
import {
  AdminModal,
  modalLabelClass,
  modalPrimaryButtonClass,
  modalSecondaryButtonClass,
} from "@/components/admin/ui/AdminModal";
import {
  adminCardClass,
  adminFieldClass,
} from "@/components/admin/ui/admin-styles";
import { BattlePassPlayerSearch } from "./BattlePassPlayerSearch";
import { BattlePassDeliveryGroups } from "./BattlePassDeliveryGroups";
import { BattlePassPhysicalRewardsExport } from "./BattlePassPhysicalRewardsExport";
import {
  adjustAdminBattlePassPlayerProgressAction,
  getAdminBattlePassPlayersAction,
  fulfillStoreBattlePassDeliveriesAction,
  type AdminBattlePassPlayerProgress,
  type AdminBattlePassPlayersResult,
} from "@/actions/battle-pass/admin-battle-pass.action";
import { PaginationLine } from "@/components/ui/pagination/paginationLine";
import { useBodyScrollLock } from "@/hooks/useBodyScrollLock";
import { useToastStore, useUIStore } from "@/store";

type BattlePassPlayersPanelProps = {
  battlePassId: string | null;
  passLabel?: string;
};

const emptyClassName =
  "rounded-xl border border-dashed border-slate-300 p-6 text-center text-sm text-six-mut dark:border-tournament-dark-border";

const EMPTY_RESULT: AdminBattlePassPlayersResult = {
  items: [],
  totalCount: 0,
  totalPages: 1,
  currentPage: 1,
  perPage: 20,
};

const formatDate = (value: string | null) => {
  if (!value) return "Sin ajustes";

  return new Intl.DateTimeFormat("es-CO", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(value));
};

const getUserLabel = (item: AdminBattlePassPlayerProgress) => {
  const fullName = [item.user.name, item.user.lastname].filter(Boolean).join(" ");
  return fullName || item.user.nickname;
};

export const BattlePassPlayersPanel = ({
  battlePassId,
  passLabel,
}: BattlePassPlayersPanelProps) => {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const showLoading = useUIStore((state) => state.showLoading);
  const hideLoading = useUIStore((state) => state.hideLoading);
  const showToast = useToastStore((state) => state.showToast);
  const [result, setResult] = useState<AdminBattlePassPlayersResult>(
    EMPTY_RESULT,
  );
  const requestRef = useRef(0);
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [reason, setReason] = useState("");
  const [adjustment, setAdjustment] = useState<{
    item: AdminBattlePassPlayerProgress;
    amount: 1 | -1;
  } | null>(null);
  // Arranca cargando para no mostrar un "sin resultados" falso al entrar.
  const [loading, setLoading] = useState(Boolean(battlePassId));
  useBodyScrollLock(Boolean(adjustment));
  const [error, setError] = useState<string | null>(null);

  const loadPlayers = useCallback(async () => {
    const request = ++requestRef.current;
    if (!battlePassId) {
      setResult(EMPTY_RESULT);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const nextResult = await getAdminBattlePassPlayersAction({
        battlePassId,
        page,
        query,
        perPage: 20,
      });
      if (request !== requestRef.current) return;
      setResult(nextResult);
      if (nextResult.currentPage !== page) {
        setPage(nextResult.currentPage);
      }
    } catch (loadError) {
      if (request !== requestRef.current) return;
      setError(
        loadError instanceof Error
          ? loadError.message
          : "No se pudo cargar el progreso de los jugadores.",
      );
    } finally {
      if (request === requestRef.current) setLoading(false);
    }
  }, [battlePassId, page, query]);

  useEffect(() => {
    void loadPlayers();
    return () => { requestRef.current += 1; };
  }, [loadPlayers]);

  const searchPlayers = useCallback((value: string) => {
    setQuery(value);
    setPage(1);
  }, []);

  const deliverRewards = async (userId: string, levelIds: string[]) => {
    try {
      showLoading("Registrando entrega...");
      const delivered = await fulfillStoreBattlePassDeliveriesAction({ userId, levelIds });
      requestRef.current += 1;
      setResult((current) => ({
        ...current,
        items: current.items.map((item) => item.user.id !== userId ? item : ({
          ...item,
          claimedLevels: item.claimedLevels + delivered.newlyClaimedLevelIds.length,
          pendingDeliveries: item.pendingDeliveries.filter((reward) => !delivered.levelIds.includes(reward.level.id)),
        })),
      }));
      showToast("Recompensas entregadas.", "success");
    } catch (error) {
      showToast(error instanceof Error ? error.message : "No se pudo registrar la entrega.", "error");
      throw error;
    } finally {
      hideLoading();
    }
  };

  const closeAdjustment = () => {
    setAdjustment(null);
    setReason("");
  };

  const submitAdjustment = async () => {
    if (!battlePassId || !adjustment) return;
    const normalizedReason = reason.trim();
    if (normalizedReason.length < 5) return;

    showLoading("Actualizando progreso del jugador...");
    try {
      await adjustAdminBattlePassPlayerProgressAction({
        battlePassId,
        userId: adjustment.item.user.id,
        amount: adjustment.amount,
        reason: normalizedReason,
      });
      closeAdjustment();
      await loadPlayers();
      showToast("Progreso del jugador actualizado.", "success");
    } catch (adjustmentError) {
      showToast(
        adjustmentError instanceof Error
          ? adjustmentError.message
          : "No se pudo actualizar el progreso.",
        "error",
      );
    } finally {
      hideLoading();
    }
  };

  const showSkeleton = loading && result.items.length === 0;
  const adjustmentVerb =
    adjustment && adjustment.amount > 0 ? "Subir" : "Bajar";

  return (
    <div className="space-y-4">
      <div
        className={clsx(
          adminCardClass,
          "flex flex-wrap items-center gap-2 rounded-xl p-1.5",
        )}
      >
        <BattlePassPlayerSearch onSearch={searchPlayers} />
        <p className="ml-auto whitespace-nowrap px-1 text-xs tabular-nums text-six-mut">
          {showSkeleton || !battlePassId
            ? "\u00a0"
            : `${result.totalCount} jugador${result.totalCount === 1 ? "" : "es"}`}
        </p>
        <BattlePassPhysicalRewardsExport
          battlePassId={battlePassId}
          passLabel={passLabel}
        />
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-500/40 dark:bg-red-900/20 dark:text-red-300">
          {error}
        </div>
      )}

      {!battlePassId ? (
        <p className={emptyClassName}>
          Crea un pase de batalla para ver el progreso de sus jugadores.
        </p>
      ) : showSkeleton ? (
        <div className="grid gap-3" aria-busy="true" aria-label="Cargando jugadores">
          {Array.from({ length: 4 }).map((_, index) => (
            <div
              key={index}
              className={clsx(
                adminCardClass,
                "h-[5.5rem] bg-six-ink/5 motion-safe:animate-pulse dark:bg-white/5",
              )}
            />
          ))}
        </div>
      ) : result.items.length === 0 ? (
        <p className={emptyClassName}>
          {query
            ? "No se encontraron jugadores con esa búsqueda."
            : "Todavía no hay jugadores con progreso en este pase."}
        </p>
      ) : (
        <div
          className="grid gap-3"
        >
          {result.items.map((item) => (
            <article key={item.user.id} className={clsx(adminCardClass, "p-4")}>
              <div className="flex flex-col gap-3 xl:flex-row xl:items-center">
                <div className="min-w-0 xl:w-64 xl:shrink-0">
                  <p className="truncate text-sm font-semibold text-six-ink">
                    {getUserLabel(item)}
                  </p>
                  <p className="truncate text-xs text-six-mut">
                    @{item.user.nickname} · {item.user.email ?? "Sin email"}
                  </p>
                </div>

                <dl className="grid flex-1 grid-cols-2 gap-2 text-xs sm:grid-cols-4">
                  <div className="rounded-lg bg-six-paper px-2.5 py-1.5">
                    <dt className="text-six-mut">Nivel actual</dt>
                    <dd className="text-base font-semibold tabular-nums text-six-ink">
                      {item.effectiveProgress}
                      <span className="text-xs font-normal text-six-mut">
                        {" "}
                        de {item.maxLevel}
                      </span>
                    </dd>
                  </div>
                  <div className="rounded-lg bg-six-paper px-2.5 py-1.5">
                    <dt className="text-six-mut">Por torneos</dt>
                    <dd className="text-base font-semibold tabular-nums text-six-ink">
                      {item.automaticProgress}
                    </dd>
                  </div>
                  <div className="rounded-lg bg-six-paper px-2.5 py-1.5">
                    <dt className="text-six-mut">Ajuste manual</dt>
                    <dd
                      className={clsx(
                        "text-base font-semibold tabular-nums",
                        item.manualOffset === 0 ? "text-six-mut" : "text-six-vio",
                      )}
                      title={`Último ajuste: ${formatDate(item.lastAdjustmentAt)}`}
                    >
                      {item.manualOffset > 0 ? "+" : ""}
                      {item.manualOffset}
                    </dd>
                  </div>
                  <div className="rounded-lg bg-six-paper px-2.5 py-1.5">
                    <dt className="text-six-mut">Reclamados</dt>
                    <dd className="text-base font-semibold tabular-nums text-six-ink">
                      {item.claimedLevels}
                    </dd>
                  </div>
                </dl>

                <div className="flex shrink-0 gap-2">
                  <button
                    type="button"
                    onClick={() => setAdjustment({ item, amount: -1 })}
                    className={modalSecondaryButtonClass}
                  >
                    <IoRemoveOutline className="h-4 w-4" aria-hidden="true" />
                    Bajar nivel
                  </button>
                  <button
                    type="button"
                    onClick={() => setAdjustment({ item, amount: 1 })}
                    className={modalSecondaryButtonClass}
                  >
                    <IoAddOutline className="h-4 w-4" aria-hidden="true" />
                    Subir nivel
                  </button>
                </div>
              </div>

              {item.claimedLockedLevels > 0 && (
                <p className="mt-2 text-xs text-six-mut">
                  {item.claimedLockedLevels} recompensa(s) reclamada(s) están
                  fuera del progreso actual; no se revierte ninguna entrega.
                </p>
              )}

              {item.pendingDeliveries.length > 0 && (
                <div className="mt-3 border-t border-slate-200 pt-3 dark:border-tournament-dark-border">
                  <h3 className="mb-2 text-xs font-semibold text-six-mut">
                    Recompensas físicas por entregar
                  </h3>
                  <BattlePassDeliveryGroups
                    claims={item.pendingDeliveries}
                    emptyMessage="No hay recompensas físicas pendientes en el nivel actual."
                    onDeliverClaims={deliverRewards}
                  />
                </div>
              )}
            </article>
          ))}
        </div>
      )}

      {battlePassId && !showSkeleton && result.totalPages > 1 && (
        <PaginationLine
          totalPages={result.totalPages}
          currentPage={result.currentPage}
          searchParams={searchParams}
          pathname={pathname}
          onPageChange={setPage}
        />
      )}

      {adjustment && (
        <AdminModal
          eyebrow="Ajuste manual de progreso"
          title={`${adjustmentVerb} un nivel a ${getUserLabel(adjustment.item)}`}
          description="No reemplaza el progreso que el jugador obtiene en torneos."
          closeLabel="Cerrar ajuste de progreso"
          onClose={closeAdjustment}
          onSubmit={() => void submitAdjustment()}
          footer={
            <>
              <button
                type="button"
                onClick={closeAdjustment}
                className={modalSecondaryButtonClass}
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={reason.trim().length < 5}
                className={modalPrimaryButtonClass}
              >
                {adjustmentVerb} 1 nivel
              </button>
            </>
          }
        >
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-six-paper px-4 py-3 dark:border-tournament-dark-border">
              <div>
                <p className="text-xs text-six-mut">Nivel actual</p>
                <p className="text-xl font-semibold tabular-nums text-six-ink">
                  {adjustment.item.effectiveProgress}
                </p>
              </div>
              <IoArrowForwardOutline
                className="h-5 w-5 text-six-mut"
                aria-hidden="true"
              />
              <div className="text-right">
                <p className="text-xs text-six-mut">Nivel nuevo</p>
                <p className="text-xl font-semibold tabular-nums text-six-vio">
                  {adjustment.item.effectiveProgress + adjustment.amount}
                </p>
              </div>
            </div>

            <label className={modalLabelClass}>
              Motivo
              <textarea
                autoFocus
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                maxLength={240}
                placeholder="Ej: Corrección por torneo registrado fuera de tiempo"
                className={clsx(adminFieldClass, "h-auto min-h-20 py-2")}
              />
              <span className="text-xs font-normal">
                Queda en el historial del jugador. Mínimo 5 caracteres.
              </span>
            </label>
          </div>
        </AdminModal>
      )}
    </div>
  );
};
