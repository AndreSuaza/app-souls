"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import clsx from "clsx";
import { IoReloadOutline } from "react-icons/io5";
import {
  fulfillStoreBattlePassDeliveriesAction,
  getStoreBattlePassDeliveriesAction,
  type AdminBattlePassListItem,
  type PendingBattlePassDelivery,
} from "@/actions/battle-pass/admin-battle-pass.action";
import { adminCardClass } from "@/components/admin/ui/admin-styles";
import { PaginationLine } from "@/components/ui/pagination/paginationLine";
import { useRememberedBattlePass } from "@/hooks/useRememberedBattlePass";
import { useToastStore, useUIStore } from "@/store";
import { BattlePassDeliveryGroups } from "./BattlePassDeliveryGroups";
import { BattlePassPhysicalRewardsExport } from "./BattlePassPhysicalRewardsExport";
import { BattlePassPlayerSearch } from "./BattlePassPlayerSearch";

const PAGE_SIZE = 10;

type Props = {
  // Solo se usan para saber de qué pase exportar el soporte en Excel.
  initialPasses: AdminBattlePassListItem[];
};

export const BattlePassDeliveriesPage = ({ initialPasses }: Props) => {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const showLoading = useUIStore((state) => state.showLoading);
  const hideLoading = useUIStore((state) => state.hideLoading);
  const showToast = useToastStore((state) => state.showToast);
  const [selectedPassId] = useRememberedBattlePass(initialPasses);
  const selectedPass = useMemo(
    () => initialPasses.find((pass) => pass.id === selectedPassId) ?? null,
    [initialPasses, selectedPassId],
  );

  const [claims, setClaims] = useState<PendingBattlePassDelivery[]>([]);
  const [totalClaims, setTotalClaims] = useState(0);
  const [totalPlayers, setTotalPlayers] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(1);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const requestRef = useRef(0);

  const loadClaims = useCallback(async () => {
    const request = ++requestRef.current;
    setLoading(true);
    setError(null);

    try {
      const result = await getStoreBattlePassDeliveriesAction({
        query,
        page,
        perPage: PAGE_SIZE,
      });
      if (request !== requestRef.current) return;
      setClaims(result.items);
      setTotalClaims(result.totalItems);
      setTotalPlayers(result.totalCount);
      setTotalPages(result.totalPages);
      if (result.currentPage !== page) setPage(result.currentPage);
    } catch (loadError) {
      if (request !== requestRef.current) return;
      setError(
        loadError instanceof Error
          ? loadError.message
          : "No se pudieron cargar las entregas.",
      );
    } finally {
      if (request === requestRef.current) setLoading(false);
    }
  }, [page, query]);

  useEffect(() => {
    void loadClaims();
    return () => {
      requestRef.current += 1;
    };
  }, [loadClaims]);

  const searchPlayers = useCallback((value: string) => {
    setQuery(value);
    setPage(1);
  }, []);

  const deliverClaims = async (userId: string, levelIds: string[]) => {
    try {
      showLoading("Registrando entrega...");
      const delivered = await fulfillStoreBattlePassDeliveriesAction({
        userId,
        levelIds,
      });
      requestRef.current += 1;
      setLoading(false);

      // Se actualiza la lista en pantalla sin volver a consultar el servidor.
      const isDelivered = (item: PendingBattlePassDelivery) =>
        item.user.id === userId && delivered.levelIds.includes(item.level.id);
      const removed = claims.filter(isDelivered).length;
      const userStillPending = claims.some(
        (item) => item.user.id === userId && !isDelivered(item),
      );
      const nextPlayers = Math.max(
        0,
        totalPlayers - (removed > 0 && !userStillPending ? 1 : 0),
      );
      setClaims((current) => current.filter((item) => !isDelivered(item)));
      setTotalClaims((current) => Math.max(0, current - removed));
      setTotalPlayers(nextPlayers);
      setTotalPages(Math.max(page, Math.ceil(nextPlayers / PAGE_SIZE), 1));
      showToast("Recompensas marcadas como entregadas.", "success");
    } catch (deliverError) {
      showToast(
        deliverError instanceof Error
          ? deliverError.message
          : "No se pudo registrar la entrega.",
        "error",
      );
      throw deliverError;
    } finally {
      hideLoading();
    }
  };

  const showSkeleton = loading && claims.length === 0;

  return (
    <section className="space-y-4">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight text-six-ink">
          Entregas en tienda
        </h1>
        <p className="mt-0.5 text-sm text-six-mut">
          Premios físicos que los jugadores ya ganaron y falta entregarles:
          sobres, promos, playmats y similares.
        </p>
      </header>

      <div
        className={clsx(
          adminCardClass,
          "flex flex-wrap items-center gap-2 rounded-xl p-1.5",
        )}
      >
        <BattlePassPlayerSearch onSearch={searchPlayers} />
        <p className="ml-auto whitespace-nowrap px-1 text-xs tabular-nums text-six-mut">
          {showSkeleton
            ? "\u00a0"
            : `${totalClaims} premio${totalClaims === 1 ? "" : "s"} · ${totalPlayers} jugador${totalPlayers === 1 ? "" : "es"}`}
        </p>
        <button
          type="button"
          onClick={() => void loadClaims()}
          aria-label="Actualizar entregas"
          title="Actualizar entregas"
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-300 text-six-ink transition hover:bg-six-ink/5 dark:border-tournament-dark-border dark:hover:bg-white/10"
        >
          <IoReloadOutline className="h-4 w-4" aria-hidden="true" />
        </button>
        <BattlePassPhysicalRewardsExport
          battlePassId={selectedPassId}
          passLabel={
            selectedPass
              ? `T${selectedPass.seasonNumber} · ${selectedPass.title}`
              : undefined
          }
        />
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-500/40 dark:bg-red-900/20 dark:text-red-300">
          {error}
        </div>
      )}

      {showSkeleton ? (
        <div className="grid gap-3" aria-busy="true" aria-label="Cargando entregas">
          {Array.from({ length: 4 }).map((_, index) => (
            <div
              key={index}
              className={clsx(
                adminCardClass,
                "h-24 bg-six-ink/5 motion-safe:animate-pulse dark:bg-white/5",
              )}
            />
          ))}
        </div>
      ) : (
        <div>
          <BattlePassDeliveryGroups
            claims={claims}
            pageSize={PAGE_SIZE}
            emptyMessage={
              query
                ? "No hay entregas pendientes para esta búsqueda."
                : "No hay premios físicos pendientes por entregar."
            }
            onDeliverClaims={deliverClaims}
          />
        </div>
      )}

      {!showSkeleton && totalPages > 1 && (
        <PaginationLine
          totalPages={totalPages}
          currentPage={page}
          searchParams={searchParams}
          pathname={pathname}
          onPageChange={setPage}
        />
      )}
    </section>
  );
};
