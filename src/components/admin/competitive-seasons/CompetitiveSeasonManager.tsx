"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  IoAddOutline,
  IoCheckmarkCircleOutline,
  IoChevronDownOutline,
  IoChevronUpOutline,
  IoCloseCircleOutline,
  IoCreateOutline,
  IoRefreshOutline,
  IoSwapHorizontalOutline,
} from "react-icons/io5";
import {
  activateCompetitiveSeasonAction,
  closeCompetitiveSeasonAction,
  createCompetitiveSeasonAction,
  updateCompetitiveSeasonAction,
} from "@/actions/admin/competitive-season.action";
import type { CompetitiveSeasonDashboard } from "@/actions/admin/competitive-season.action";
import { AdminDashboardKpis } from "@/components/admin/dashboard/AdminDashboardShell";
import {
  DashboardBarChart,
  DashboardChartCard,
  DashboardLineChart,
} from "@/components/admin/dashboard/AdminDashboardCharts";
import { PaginationLine } from "@/components/ui/pagination/paginationLine";
import { useAlertConfirmationStore, useToastStore, useUIStore } from "@/store";

type Season = {
  id: string;
  seasonNumber: number;
  name: string;
  description: string | null;
  status: "DRAFT" | "ACTIVE" | "CLOSED";
  startsAt: string | null;
  endsAt: string | null;
  activatedAt: string | null;
  closedAt: string | null;
  isTransition: boolean;
  createdAt: string;
};

type Props = {
  seasons: Season[];
  initialSeasonId: string | null;
  initialDashboard: CompetitiveSeasonDashboard | null;
};

const statusLabel: Record<Season["status"], string> = {
  DRAFT: "Borrador",
  ACTIVE: "Activa",
  CLOSED: "Cerrada",
};

const dateLabel = (value: string | null) =>
  value
    ? new Intl.DateTimeFormat("es-CO", { dateStyle: "medium" }).format(
        new Date(value),
      )
    : "Sin fecha";

const shortDateLabel = (value: string) =>
  new Intl.DateTimeFormat("es-CO", { day: "2-digit", month: "short" }).format(
    new Date(value),
  );

const numberLabel = (value: number) =>
  new Intl.NumberFormat("es-CO").format(value);

const tableCardClass =
  "rounded-2xl border border-slate-200 bg-six-surface p-5 dark:border-tournament-dark-border dark:shadow-lg";

type RankingSort =
  | "eloRank"
  | "nickname"
  | "eloPoints"
  | "victoryPoints"
  | "matchesPlayed"
  | "winrate";

export const CompetitiveSeasonManager = ({
  seasons,
  initialSeasonId,
  initialDashboard,
}: Props) => {
  const router = useRouter();
  const searchParams = useSearchParams() ?? new URLSearchParams();
  const [isPending, startTransition] = useTransition();
  const [isRefreshing, startRefreshTransition] = useTransition();
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Season | null>(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [startsAt, setStartsAt] = useState("");
  const [endsAt, setEndsAt] = useState("");
  const showToast = useToastStore((state) => state.showToast);
  const showLoading = useUIStore((state) => state.showLoading);
  const hideLoading = useUIStore((state) => state.hideLoading);
  const wasRefreshing = useRef(false);
  const openConfirmation = useAlertConfirmationStore(
    (state) => state.openAlertConfirmation,
  );
  const selected =
    seasons.find((season) => season.id === initialSeasonId) ?? null;
  const dashboard = initialDashboard;
  const nextSeasonNumber = useMemo(
    () =>
      seasons
        .filter((season) => !season.isTransition)
        .reduce((max, season) => Math.max(max, season.seasonNumber), 0) + 1,
    [seasons],
  );

  useEffect(() => {
    if (isRefreshing) {
      wasRefreshing.current = true;
      showLoading("Actualizando temporada...");
      return;
    }
    if (wasRefreshing.current) {
      wasRefreshing.current = false;
      hideLoading();
    }
  }, [hideLoading, isRefreshing, showLoading]);

  const run = (operation: () => Promise<unknown>, success: string) => {
    startTransition(async () => {
      try {
        await operation();
        showToast(success, "success");
        router.refresh();
      } catch (error) {
        showToast(
          error instanceof Error
            ? error.message
            : "No se pudo completar la operación.",
          "error",
        );
      }
    });
  };

  const openCreate = (initialName = `Temporada ${nextSeasonNumber}`) => {
    setEditing(null);
    setName(initialName);
    setDescription("");
    setStartsAt("");
    setEndsAt("");
    setShowForm(true);
  };

  const openEdit = (season: Season) => {
    setEditing(season);
    setName(season.name);
    setDescription(season.description ?? "");
    setStartsAt(season.startsAt?.slice(0, 10) ?? "");
    setEndsAt(season.endsAt?.slice(0, 10) ?? "");
    setShowForm(true);
  };

  const submitForm = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const input = {
      name,
      description: description || null,
      startsAt: startsAt || null,
      endsAt: endsAt || null,
    };
    if (editing) {
      run(
        () => updateCompetitiveSeasonAction({ ...input, seasonId: editing.id }),
        "Temporada actualizada.",
      );
    } else {
      startTransition(async () => {
        try {
          const result = await createCompetitiveSeasonAction(input);
          showToast("Temporada creada en borrador.", "success");
          const params = new URLSearchParams(window.location.search);
          params.set("seasonId", result.season.id);
          params.delete("rankingPage");
          params.delete("rankingSort");
          params.delete("rankingDirection");
          router.push(`/admin/temporadas?${params.toString()}`, {
            scroll: false,
          });
        } catch (error) {
          showToast(
            error instanceof Error
              ? error.message
              : "No se pudo crear la temporada.",
            "error",
          );
        }
      });
    }
    setShowForm(false);
  };

  const selectSeason = (seasonId: string) => {
    const params = new URLSearchParams(window.location.search);
    params.set("seasonId", seasonId);
    params.delete("rankingPage");
    params.delete("rankingSort");
    params.delete("rankingDirection");
    startTransition(() =>
      router.push(`/admin/temporadas?${params.toString()}`, { scroll: false }),
    );
  };

  const selectRankingPage = (page: number) => {
    if (!dashboard) return;
    const params = new URLSearchParams(window.location.search);
    params.set("seasonId", initialSeasonId ?? "");
    params.set("rankingPage", String(page));
    startTransition(() =>
      router.push(`/admin/temporadas?${params.toString()}`, { scroll: false }),
    );
  };

  const selectRankingSort = (sort: RankingSort) => {
    if (!dashboard) return;
    const currentSort = dashboard.ranking.sort as RankingSort;
    const currentDirection = dashboard.ranking.direction as "asc" | "desc";
    const params = new URLSearchParams(window.location.search);
    params.set("seasonId", initialSeasonId ?? "");
    params.set("rankingPage", "1");
    params.set("rankingSort", sort);
    params.set(
      "rankingDirection",
      currentSort === sort
        ? currentDirection === "asc"
          ? "desc"
          : "asc"
        : sort === "nickname"
          ? "asc"
          : "desc",
    );
    startTransition(() =>
      router.push(`/admin/temporadas?${params.toString()}`, { scroll: false }),
    );
  };

  const refreshDashboard = () => {
    startRefreshTransition(() => router.refresh());
  };

  const activateSeason = (season: Season) => {
    const activeSeason = seasons.find(
      (candidate) => candidate.status === "ACTIVE" && !candidate.isTransition,
    );
    if (!activeSeason) {
      run(
        () => activateCompetitiveSeasonAction({ seasonId: season.id }),
        "Temporada activada.",
      );
      return;
    }

    openConfirmation({
      text: "¿Cerrar la temporada actual y activar esta?",
      description: `Se cerrará ${activeSeason.name}, se guardará su histórico y se reiniciarán sus contadores antes de activar ${season.name}.`,
      confirmText: "CERRAR Y ACTIVAR",
      confirmPlaceholder: "Escribe CERRAR Y ACTIVAR",
      action: async () => {
        try {
          await closeCompetitiveSeasonAction({ seasonId: activeSeason.id });
          await activateCompetitiveSeasonAction({ seasonId: season.id });
          showToast(
            "Temporada anterior cerrada y nueva temporada activada.",
            "success",
          );
          router.refresh();
          return true;
        } catch (error) {
          showToast(
            error instanceof Error
              ? error.message
              : "No se pudo activar la temporada.",
            "error",
          );
          return false;
        }
      },
    });
  };

  const confirmClose = (season: Season, restart: boolean) => {
    openConfirmation({
      text: restart
        ? "¿Cerrar y preparar la siguiente temporada?"
        : "¿Cerrar esta temporada?",
      description:
        "Se guardará un snapshot de todos los jugadores y se reiniciarán ELO, PV, partidas y torneos. Esta acción es definitiva.",
      confirmText: restart ? "CERRAR Y PREPARAR" : "CERRAR TEMPORADA",
      confirmPlaceholder: restart
        ? "Escribe CERRAR Y PREPARAR"
        : "Escribe CERRAR TEMPORADA",
      action: async () => {
        try {
          await closeCompetitiveSeasonAction({ seasonId: season.id });
          if (restart) {
            showToast(
              "Temporada cerrada. Completa los datos de la siguiente temporada.",
              "success",
            );
            openCreate(`Temporada ${season.seasonNumber + 1}`);
          } else {
            showToast("Temporada cerrada y snapshot guardado.", "success");
          }
          router.refresh();
          return true;
        } catch (error) {
          showToast(
            error instanceof Error
              ? error.message
              : "No se pudo cerrar la temporada.",
            "error",
          );
          return false;
        }
      },
    });
  };

  const kpis = dashboard
    ? [
        { label: "Jugadores", value: dashboard.kpis.players },
        { label: "Torneos", value: dashboard.kpis.tournaments },
        { label: "Partidas", value: dashboard.kpis.matches },
        { label: "PV otorgados", value: dashboard.kpis.pvAwarded },
        { label: "PV ajustados", value: dashboard.kpis.pvAdjusted },
        { label: "PV gastados", value: dashboard.kpis.pvSpent },
      ]
    : [];

  const eloChart = useMemo(
    () =>
      dashboard?.topPlayers
        .slice(0, 10)
        .map((player) => ({
          name: player.nickname,
          value: player.eloPoints,
          href: `/perfil/${player.id}`,
        })) ?? [],
    [dashboard],
  );
  const pvChart = useMemo(
    () =>
      dashboard?.topPvPlayers
        .slice(0, 10)
        .map((player) => ({
          name: player.nickname,
          value: player.victoryPoints,
          href: `/perfil/${player.id}`,
        })) ?? [],
    [dashboard],
  );
  const activityChart = useMemo(
    () =>
      dashboard?.daily.map((metric) => ({
        label: shortDateLabel(metric.date),
        value: metric.matches,
      })) ?? [],
    [dashboard],
  );
  const pvMovementChart = useMemo(
    () =>
      dashboard?.daily.map((metric) => ({
        label: shortDateLabel(metric.date),
        value: metric.pvAwarded + metric.pvAdjusted - metric.pvSpent,
      })) ?? [],
    [dashboard],
  );
  const tournamentChart = useMemo(
    () =>
      dashboard?.daily.map((metric) => ({
        label: shortDateLabel(metric.date),
        value: metric.tournaments,
      })) ?? [],
    [dashboard],
  );
  const storeChart = useMemo(
    () =>
      dashboard?.stores.map((store) => ({
        name: store.storeName,
        value: store.uniquePlayers,
      })) ?? [],
    [dashboard],
  );
  const sortIndicator = (sort: RankingSort) => {
    if (dashboard?.ranking.sort !== sort)
      return <span className="ml-1 opacity-40">↕</span>;
    return dashboard.ranking.direction === "asc" ? (
      <IoChevronUpOutline className="ml-1 inline-block h-3 w-3" />
    ) : (
      <IoChevronDownOutline className="ml-1 inline-block h-3 w-3" />
    );
  };

  return (
    <section className="space-y-4">
      <div className="flex flex-col gap-5 xl:flex-row xl:items-end xl:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-six-ink">
            Temporadas competitivas
          </h1>
          <p className="mt-0.5 max-w-2xl text-sm text-six-mut">
            Consulta el rendimiento, la actividad y los rankings de cada ciclo
            competitivo.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <label className="sr-only" htmlFor="competitive-season-select">
            Temporada
          </label>
          <select
            id="competitive-season-select"
            value={initialSeasonId ?? ""}
            onChange={(event) => selectSeason(event.target.value)}
            className="h-10 min-w-[230px] rounded-lg border border-slate-300 bg-six-surface px-3 text-sm font-semibold text-six-ink outline-none focus:border-six-vio focus-visible:outline-none dark:border-tournament-dark-border"
          >
            <option value="" disabled>
              Selecciona una temporada
            </option>
            {seasons.map((season) => (
              <option key={season.id} value={season.id}>
                {season.isTransition
                  ? "Histórico previo"
                  : `${season.name} · ${statusLabel[season.status]}`}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={refreshDashboard}
            disabled={isRefreshing}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-300 text-six-mut transition hover:border-six-vio hover:text-six-vio disabled:cursor-wait disabled:opacity-60 dark:border-tournament-dark-border dark:hover:text-white"
            aria-label="Actualizar temporada"
            title="Actualizar temporada"
          >
            <IoRefreshOutline
              size={18}
              className={isRefreshing ? "animate-spin" : undefined}
            />
          </button>
          <button
            type="button"
            onClick={() => openCreate()}
            title="Crear una nueva temporada"
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-six-vio px-4 text-sm font-semibold text-white transition hover:bg-six-vio/90"
          >
            <IoAddOutline size={18} /> Nueva temporada
          </button>
        </div>
      </div>

      {!selected && (
        <div className={tableCardClass}>
          <p className="text-sm text-six-mut">
            No hay temporadas creadas todavía.
          </p>
        </div>
      )}

      {selected && dashboard && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg font-semibold text-six-ink">
                  {selected.isTransition ? "Histórico previo" : selected.name}
                </h2>
                <span className="rounded-full bg-six-vio/10 px-2.5 py-1 text-xs font-semibold text-six-vio">
                  {statusLabel[selected.status]}
                </span>
              </div>
              <p className="mt-1 text-xs text-six-mut">
                {dateLabel(selected.startsAt)} — {dateLabel(selected.endsAt)}
              </p>
            </div>
            <div className="flex items-center gap-3">
              {(selected.status === "DRAFT" ||
                selected.status === "ACTIVE") && (
                <button
                  type="button"
                  onClick={() => openEdit(selected)}
                  title="Editar temporada"
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-six-ink hover:border-six-vio hover:text-six-vio dark:border-tournament-dark-border dark:hover:text-white"
                >
                  <IoCreateOutline /> Editar
                </button>
              )}
              {selected.status === "DRAFT" && (
                <button
                  type="button"
                  onClick={() => activateSeason(selected)}
                  title="Activar temporada"
                  className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                >
                  <IoCheckmarkCircleOutline /> Activar
                </button>
              )}
              {selected.status === "ACTIVE" && (
                <>
                  <button
                    type="button"
                    onClick={() => confirmClose(selected, false)}
                    title="Cerrar temporada y guardar su histórico"
                    className="inline-flex items-center gap-2 rounded-lg bg-amber-600 px-3 py-2 text-xs font-semibold text-white hover:bg-amber-700"
                  >
                    <IoCloseCircleOutline /> Cerrar
                  </button>
                  <button
                    type="button"
                    onClick={() => confirmClose(selected, true)}
                    title="Cerrar temporada y preparar la siguiente"
                    className="hidden items-center gap-2 rounded-lg border border-six-vio/40 px-3 py-2 text-xs font-semibold text-six-vio hover:bg-six-vio/10 sm:inline-flex"
                  >
                    <IoSwapHorizontalOutline /> Preparar siguiente
                  </button>
                </>
              )}
            </div>
          </div>

          <AdminDashboardKpis items={kpis} />

          <div className="grid gap-6 xl:grid-cols-[1.35fr_1fr]">
            <DashboardChartCard
              title="Ranking ELO"
              subtitle="Los 10 jugadores con mayor ELO de la temporada"
              chartClassName="min-h-[22rem]"
            >
              <DashboardBarChart data={eloChart} name="ELO" layout="rows" />
            </DashboardChartCard>
            <DashboardChartCard
              title="Actividad de partidas"
              subtitle="Partidas registradas por fecha"
              chartClassName="h-[22rem]"
            >
              <DashboardLineChart data={activityChart} name="Partidas" />
            </DashboardChartCard>
          </div>

          <div className="grid gap-6 xl:grid-cols-[1fr_1.35fr]">
            <DashboardChartCard
              title="Ranking de PV"
              subtitle="Los jugadores con más puntos de victoria"
              chartClassName="min-h-[22rem]"
            >
              <DashboardBarChart
                data={pvChart}
                name="PV"
                layout="rows"
                series={3}
              />
            </DashboardChartCard>
            <DashboardChartCard
              title="Movimiento neto de PV"
              subtitle="PV otorgados, ajustados y gastados por fecha"
              chartClassName="h-[22rem]"
            >
              <DashboardLineChart
                data={pvMovementChart}
                name="PV netos"
                series={3}
                allowDecimals
              />
            </DashboardChartCard>
          </div>

          <DashboardChartCard
            title="Torneos por fecha"
            subtitle="Cantidad de torneos finalizados durante la temporada seleccionada"
            chartClassName="h-[20rem]"
          >
            <DashboardLineChart
              data={tournamentChart}
              name="Torneos"
              series={2}
              singleValue
            />
          </DashboardChartCard>

          <DashboardChartCard
            title="Tiendas participantes"
            subtitle="Jugadores únicos por tienda"
            chartClassName="min-h-40"
          >
            <DashboardBarChart
              data={storeChart}
              name="Jugadores únicos"
              layout="rows"
            />
          </DashboardChartCard>

          <div className={tableCardClass}>
            <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-six-ink">
                  Ranking detallado
                </h2>
                <p className="mt-1 text-xs text-six-mut">
                  Ordena ELO, PV, partidas y tasa de victorias. Mostrando{" "}
                  {dashboard.ranking.rows.length} de{" "}
                  {numberLabel(dashboard.ranking.total)} jugadores.
                </p>
              </div>
              <span className="text-xs text-six-mut">
                Página {dashboard.ranking.page} de{" "}
                {dashboard.ranking.totalPages}
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[620px] text-left text-sm">
                <thead className="text-[11px] uppercase tracking-wide text-six-mut">
                  <tr>
                    <th className="pb-3">
                      <button
                        type="button"
                        onClick={() => selectRankingSort("eloRank")}
                        className="inline-flex items-center font-semibold hover:text-emerald-500"
                        aria-label="Ordenar por posición"
                      >
                        # {sortIndicator("eloRank")}
                      </button>
                    </th>
                    <th className="pb-3">
                      <button
                        type="button"
                        onClick={() => selectRankingSort("nickname")}
                        className="inline-flex items-center font-semibold hover:text-emerald-500"
                        aria-label="Ordenar por jugador"
                      >
                        Jugador {sortIndicator("nickname")}
                      </button>
                    </th>
                    <th className="pb-3 text-right">
                      <button
                        type="button"
                        onClick={() => selectRankingSort("eloPoints")}
                        className="inline-flex items-center font-semibold hover:text-emerald-500"
                        aria-label="Ordenar por ELO"
                      >
                        ELO {sortIndicator("eloPoints")}
                      </button>
                    </th>
                    <th className="pb-3 text-right">
                      <button
                        type="button"
                        onClick={() => selectRankingSort("victoryPoints")}
                        className="inline-flex items-center font-semibold hover:text-emerald-500"
                        aria-label="Ordenar por PV"
                      >
                        PV {sortIndicator("victoryPoints")}
                      </button>
                    </th>
                    <th className="pb-3 text-right">
                      <button
                        type="button"
                        onClick={() => selectRankingSort("matchesPlayed")}
                        className="inline-flex items-center font-semibold hover:text-emerald-500"
                        aria-label="Ordenar por partidas"
                      >
                        Partidas {sortIndicator("matchesPlayed")}
                      </button>
                    </th>
                    <th className="pb-3 text-right">
                      <button
                        type="button"
                        onClick={() => selectRankingSort("winrate")}
                        className="inline-flex items-center font-semibold hover:text-emerald-500"
                        aria-label="Ordenar por winrate"
                      >
                        Winrate {sortIndicator("winrate")}
                      </button>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {dashboard.ranking.rows.map((player) => (
                    <tr
                      key={player.id}
                      className="border-t border-slate-200 dark:border-tournament-dark-border"
                    >
                      <td className="py-3 text-six-mut">{player.position}</td>
                      <td className="py-3 font-semibold text-six-ink">
                        {player.nickname}
                      </td>
                      <td className="py-3 text-right font-semibold text-emerald-600 dark:text-emerald-400">
                        {numberLabel(player.eloPoints)}
                      </td>
                      <td className="py-3 text-right text-six-ink">
                        {numberLabel(player.victoryPoints)}
                      </td>
                      <td className="py-3 text-right text-six-ink">
                        {numberLabel(player.matchesPlayed)}
                      </td>
                      <td className="py-3 text-right text-six-ink">
                        {player.winrate}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <PaginationLine
              totalPages={dashboard.ranking.totalPages}
              currentPage={dashboard.ranking.page}
              searchParams={searchParams}
              pathname="/admin/temporadas"
              onPageChange={selectRankingPage}
            />
          </div>
        </>
      )}

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <form
            onSubmit={submitForm}
            className="w-full max-w-lg space-y-4 rounded-2xl border border-slate-200 bg-six-surface p-6 shadow-2xl dark:border-tournament-dark-border"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-semibold text-six-ink">
                {editing ? "Editar temporada" : "Nueva temporada"}
              </h2>
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-300 text-xl text-six-mut hover:border-six-vio hover:text-six-vio dark:border-tournament-dark-border dark:hover:text-white"
                aria-label="Cerrar"
              >
                ×
              </button>
            </div>
            <label className="block text-sm text-six-ink">
              Nombre
              <input
                value={name}
                onChange={(event) => setName(event.target.value)}
                required
                maxLength={80}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-six-surface px-3 py-2 text-six-ink outline-none focus:border-six-vio focus-visible:outline-none dark:border-tournament-dark-border dark:bg-white/5"
              />
            </label>
            <label className="block text-sm text-six-ink">
              Descripción
              <textarea
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                maxLength={500}
                rows={3}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-six-surface px-3 py-2 text-six-ink outline-none focus:border-six-vio focus-visible:outline-none dark:border-tournament-dark-border dark:bg-white/5"
              />
            </label>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block text-sm text-six-ink">
                Inicio
                <input
                  type="date"
                  value={startsAt}
                  onChange={(event) => setStartsAt(event.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-six-surface px-3 py-2 text-six-ink dark:border-tournament-dark-border dark:bg-white/5"
                />
              </label>
              <label className="block text-sm text-six-ink">
                Cierre previsto
                <input
                  type="date"
                  value={endsAt}
                  onChange={(event) => setEndsAt(event.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-six-surface px-3 py-2 text-six-ink dark:border-tournament-dark-border dark:bg-white/5"
                />
              </label>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-six-ink dark:border-tournament-dark-border"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={isPending}
                className="rounded-lg bg-six-vio px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
              >
                Guardar
              </button>
            </div>
          </form>
        </div>
      )}
    </section>
  );
};
