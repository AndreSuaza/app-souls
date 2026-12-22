"use server";

import { auth } from "@/auth";
import {
  addToAverageDateMap,
  addToDateMap,
  buildAverageDateSeries,
  buildComparedDateSeries,
  buildSparseDateSeries,
  buildSparseAverageDateSeries,
  buildTopPlayersAverageSeries,
  percentageChange,
  percentageOf,
  resolveDashboardPeriod,
  splitRetention,
  sumValues,
} from "@/logic/admin-dashboard";
import { prisma } from "@/lib/prisma";
import { PLAYER_ROLES } from "@/models/roles.models";
import {
  AdminDashboardFiltersSchema,
  type AdminDashboardFilters,
} from "@/schemas";
import { Prisma, TournamentStatus } from "@prisma/client";

type DashboardInput = Partial<AdminDashboardFilters> | undefined;

export type DashboardKpi = {
  label: string;
  value: number;
  previousValue?: number;
  change?: number;
  suffix?: string;
  // Aclara qué mide el indicador cuando el nombre no basta.
  hint?: string;
};

export type DashboardSeriesPoint = {
  date: string;
  label: string;
  value: number;
  players?: number;
  previous?: number;
};

export type DashboardRankingPoint = {
  label: string;
  value: number;
  players: number;
};

export type DashboardStoreRow = {
  store: string;
  tournaments: number;
  entries: number;
  uniquePlayers: number;
  averagePlayers: number;
  completion: number;
};

export type DashboardRetention = {
  returning: number;
  fresh: number;
  lost: number;
  previousTotal: number;
  currentTotal: number;
  retentionRate: number;
  registered: number;
  activated: number;
  activationRate: number;
  tournamentNewcomers: number;
  tournamentReturning: number;
};

export type AppDashboardData = {
  period: {
    from: string;
    to: string;
    previousFrom: string;
    previousTo: string;
    label: string;
    previousLabel: string;
  };
  updatedAt: string;
  kpis: DashboardKpi[];
  usersSeries: DashboardSeriesPoint[];
  tournamentsByStatus: Array<{ name: string; value: number; color: string }>;
  uniquePlayersByStore: Array<{ name: string; value: number; color?: string }>;
  storeRanking: DashboardStoreRow[];
  // Usuarios únicos por tipo de actividad; un usuario puede estar en varias.
  activityBySource: Array<{ name: string; value: number }>;
  // Inscripciones a torneos repartidas por día de la semana.
  weekdayEntries: Array<{ name: string; value: number }>;
  activeUsersSplit: Array<{ name: string; value: number }>;
  // Tasas en porcentaje (0-100).
  rates: Array<{ name: string; value: number; detail: string }>;
  simulatorSeries: DashboardSeriesPoint[];
  simulatorAvailable: boolean;
  alerts: Array<{ title: string; description: string; severity: "info" | "warning" | "critical" }>;
};

export type TournamentDashboardData = {
  period: AppDashboardData["period"];
  updatedAt: string;
  kpis: DashboardKpi[];
  createdSeries: DashboardSeriesPoint[];
  averagePlayersSeries: DashboardSeriesPoint[];
  durationSeries: DashboardSeriesPoint[];
  statusBreakdown: Array<{ name: string; value: number; color: string }>;
  formatBreakdown: Array<{ name: string; value: number; color?: string }>;
  playersRanking: Array<{ name: string; value: number; href: string }>;
  storeRanking: DashboardStoreRow[];
  biggestTournaments: Array<{
    id: string;
    title: string;
    store: string;
    date: string;
    players: number;
    status: string;
  }>;
  activePlayers: Array<{
    nickname: string;
    tournaments: number;
    points: number;
  }>;
};

export type UserDashboardData = {
  period: AppDashboardData["period"];
  updatedAt: string;
  kpis: DashboardKpi[];
  registrationsSeries: DashboardSeriesPoint[];
  roleBreakdown: Array<{ name: string; value: number; color?: string }>;
  statusBreakdown: Array<{ name: string; value: number; color?: string }>;
  activityBreakdown: Array<{ name: string; value: number; color: string }>;
  retention: DashboardRetention;
};

export type PvDashboardData = {
  period: UserDashboardData["period"];
  updatedAt: string;
  kpis: DashboardKpi[];
  movementsSeries: DashboardSeriesPoint[];
  topPlayersAverageSeries: DashboardRankingPoint[];
  distribution: Array<{ name: string; value: number; color?: string }>;
  topUsers: Array<{ name: string; value: number; role: string; share: number }>;
};
export type SimulatorDashboardData = {
  available: boolean;
  updatedAt: string;
  error?: string;
  playerUserIds: string[];
  kpis: DashboardKpi[];
  matchesSeries: DashboardSeriesPoint[];
  concurrencySeries: DashboardSeriesPoint[];
  durationSeries: DashboardSeriesPoint[];
  audioMutedUsersSeries: DashboardSeriesPoint[];
  completionByMode: Array<{ name: string; value: number }>;
  durationByMode: Array<{ name: string; value: number }>;
};

const requireAdmin = async () => {
  const session = await auth();
  if (!session?.user?.idd || session.user.role !== "admin") {
    throw new Error("No tienes permisos para consultar analítica administrativa.");
  }
};

const parseInput = (input: DashboardInput) =>
  AdminDashboardFiltersSchema.parse(input ?? {});

const periodDayFormat = new Intl.DateTimeFormat("es-CO", {
  day: "numeric",
  month: "short",
  year: "numeric",
});

const rangeLabel = (from: Date, to: Date) =>
  `${periodDayFormat.format(from)} – ${periodDayFormat.format(to)}`;

// Las etiquetas se arman en el servidor para que coincidan con el corte de
// días que usaron las consultas, sea cual sea la zona horaria del navegador.
const periodDto = (period: ReturnType<typeof resolveDashboardPeriod>) => ({
  label: rangeLabel(period.from, period.to),
  previousLabel: rangeLabel(period.previousFrom, period.previousTo),
  from: period.from.toISOString(),
  to: period.to.toISOString(),
  previousFrom: period.previousFrom.toISOString(),
  previousTo: period.previousTo.toISOString(),
});

const statusLabels: Record<string, string> = {
  pending: "Pendientes",
  in_progress: "En curso",
  finished: "Finalizados",
  cancelled: "Cancelados",
};

const statusColors: Record<string, string> = {
  pending: "#a78bfa",
  in_progress: "#f59e0b",
  finished: "#22c55e",
  cancelled: "#ef4444",
};

const buildTournamentWhere = (
  filters: AdminDashboardFilters,
  from: Date,
  to: Date,
): Prisma.TournamentWhereInput =>
  filters.tournamentId
    ? { id: filters.tournamentId }
    : {
        createDate: { gte: from, lte: to },
        ...(filters.storeId ? { storeId: filters.storeId } : {}),
        ...(filters.format && filters.format !== "all" ? { format: filters.format } : {}),
        ...(filters.status && filters.status !== "all" ? { status: filters.status } : {}),
      };

const buildUserWhere = (filters: AdminDashboardFilters): Prisma.UserWhereInput => ({
  ...(filters.storeId ? { storeId: filters.storeId } : {}),
  ...(filters.role && filters.role !== "all" ? { role: filters.role === "player" ? { in: PLAYER_ROLES } : filters.role } : {}),
  ...(filters.userStatus && filters.userStatus !== "all" ? { status: filters.userStatus } : {}),
});

// Usuarios activos por fuente y en total. Cada fuente cuenta usuarios únicos.
const getActivityBySource = async (
  from: Date,
  to: Date,
  filters: AdminDashboardFilters,
  simulatorPlayerIds: string[] = [],
) => {
  const scopedUsers = filters.storeId
    ? await prisma.user.findMany({ where: { storeId: filters.storeId }, select: { id: true } })
    : null;
  const allowedIds = scopedUsers ? new Set(scopedUsers.map(({ id }) => id)) : null;
  const [tournaments, decks, likes, rewards, purchases] = await Promise.all([
    prisma.tournamentPlayer.findMany({ where: { createDate: { gte: from, lte: to } }, select: { userId: true } }),
    prisma.deck.findMany({ where: { createdAt: { gte: from, lte: to } }, select: { userId: true } }),
    prisma.like.findMany({ where: { createdAt: { gte: from, lte: to } }, select: { userId: true } }),
    prisma.battlePassClaim.findMany({ where: { claimedAt: { gte: from, lte: to } }, select: { userId: true } }),
    prisma.avatarPurchase.findMany({ where: { createdAt: { gte: from, lte: to } }, select: { userId: true } }),
  ]);
  const scoped = (userIds: string[]) =>
    new Set(userIds.filter((userId) => !allowedIds || allowedIds.has(userId)));
  const fromRows = (rows: Array<{ userId: string }>) => scoped(rows.map(({ userId }) => userId));
  const sources = [
    { name: "Torneos", ids: fromRows(tournaments) },
    { name: "Simulador", ids: scoped(simulatorPlayerIds) },
    { name: "Mazos", ids: fromRows(decks) },
    { name: "Likes", ids: fromRows(likes) },
    { name: "Pase de batalla", ids: fromRows(rewards) },
    { name: "Compras", ids: fromRows(purchases) },
  ];
  const ids = new Set<string>();
  sources.forEach((source) => source.ids.forEach((userId) => ids.add(userId)));
  return {
    ids: [...ids],
    sources: sources.map((source) => ({ name: source.name, value: source.ids.size })),
  };
};

const getActiveUserIds = async (
  from: Date,
  to: Date,
  filters: AdminDashboardFilters,
  simulatorPlayerIds: string[] = [],
) => (await getActivityBySource(from, to, filters, simulatorPlayerIds)).ids;

const countUsersIn = async (filters: AdminDashboardFilters, ids: string[]) => {
  if (ids.length === 0) return 0;
  return prisma.user.count({ where: { ...buildUserWhere(filters), id: { in: ids } } });
};

const WEEKDAYS = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];
const weekdayFormat = new Intl.DateTimeFormat("en-US", { weekday: "short", timeZone: "America/Bogota" });
const WEEKDAY_INDEX: Record<string, number> = { Mon: 0, Tue: 1, Wed: 2, Thu: 3, Fri: 4, Sat: 5, Sun: 6 };

// Una sola lectura de torneos alimenta el ranking por tienda y el reparto semanal.
const getTournamentActivity = async (
  filters: AdminDashboardFilters,
  from: Date,
  to: Date,
) => {
  const tournaments = await prisma.tournament.findMany({
    where: {
      date: { gte: from, lte: to },
      status: { in: [TournamentStatus.in_progress, TournamentStatus.finished] },
      ...(filters.storeId ? { storeId: filters.storeId } : {}),
    },
    select: {
      storeId: true,
      status: true,
      date: true,
      store: { select: { name: true } },
      tournamentPlayers: { select: { userId: true } },
    },
  });
  const weekdayTotals = WEEKDAYS.map(() => 0);
  tournaments.forEach(({ date, tournamentPlayers }) => {
    weekdayTotals[WEEKDAY_INDEX[weekdayFormat.format(date)] ?? 0] += tournamentPlayers.length;
  });

  return {
    storeRanking: buildStoreRanking(tournaments),
    weekdayEntries: WEEKDAYS.map((name, index) => ({ name, value: weekdayTotals[index] })),
  };
};

type StoreRankingSource = {
  storeId: string;
  status: TournamentStatus;
  store: { name: string };
  tournamentPlayers: Array<{ userId: string }>;
};

const buildStoreRanking = (tournaments: StoreRankingSource[]): DashboardStoreRow[] => {
  const byStore = new Map<
    string,
    { store: string; tournaments: number; finished: number; entries: number; players: Set<string> }
  >();

  tournaments.forEach((tournament) => {
    const report = byStore.get(tournament.storeId) ?? {
      store: tournament.store.name,
      tournaments: 0,
      finished: 0,
      entries: 0,
      players: new Set<string>(),
    };
    report.tournaments += 1;
    if (tournament.status === TournamentStatus.finished) report.finished += 1;
    report.entries += tournament.tournamentPlayers.length;
    tournament.tournamentPlayers.forEach(({ userId }) => report.players.add(userId));
    byStore.set(tournament.storeId, report);
  });

  return [...byStore.values()]
    .map(({ store, tournaments: total, finished, entries, players }) => ({
      store,
      tournaments: total,
      entries,
      uniquePlayers: players.size,
      averagePlayers: total ? Math.round((entries / total) * 10) / 10 : 0,
      completion: percentageOf(finished, total),
    }))
    .sort(
      (left, right) =>
        right.uniquePlayers - left.uniquePlayers || left.store.localeCompare(right.store),
    );
};

const previousKeys = (period: ReturnType<typeof resolveDashboardPeriod>) => ({
  from: period.previousFrom.toISOString().slice(0, 10),
  to: period.previousTo.toISOString().slice(0, 10),
});

const simulatorKpi = (report: SimulatorDashboardData, label: string) =>
  report.kpis.find((item) => item.label === label)?.value ?? 0;

const compared = (label: string, value: number, previousValue: number, extra: Partial<DashboardKpi> = {}): DashboardKpi => ({
  label,
  value,
  previousValue,
  change: percentageChange(value, previousValue),
  ...extra,
});

const getSimulatorReport = async (input: AdminDashboardFilters): Promise<SimulatorDashboardData> => {
  const base = {
    from: input.from,
    to: input.to,
    mode: input.mode,
    matchMode: input.matchMode,
    status: input.simulatorStatus,
  };
  const url = process.env.SIMULATOR_ADMIN_API_URL?.trim();
  const token = process.env.SIMULATOR_ADMIN_API_TOKEN?.trim();
  if (!url || !token) {
    return {
      available: false,
      updatedAt: new Date().toISOString(),
      error: "El API administrativo del simulador no está configurado.",
      playerUserIds: [],
      kpis: [],
      matchesSeries: [],
      concurrencySeries: [],
      durationSeries: [],
      audioMutedUsersSeries: [],
      completionByMode: [],
      durationByMode: [],
    };
  }

  try {
    const response = await fetch(`${url.replace(/\/$/, "")}/admin/reports/overview`, {
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      cache: "no-store",
      signal: AbortSignal.timeout(5_000),
      method: "POST",
      body: JSON.stringify(base),
    });
    if (!response.ok) throw new Error(`El simulador respondió ${response.status}.`);
    const payload = (await response.json()) as Partial<SimulatorDashboardData>;
    return {
      ...payload,
      audioMutedUsersSeries: payload.audioMutedUsersSeries ?? [],
    } as SimulatorDashboardData;
  } catch (error) {
    return {
      available: false,
      updatedAt: new Date().toISOString(),
      error: error instanceof Error ? error.message : "No se pudo consultar el simulador.",
      playerUserIds: [],
      kpis: [],
      matchesSeries: [],
      concurrencySeries: [],
      durationSeries: [],
      audioMutedUsersSeries: [],
      completionByMode: [],
      durationByMode: [],
    };
  }
};

export const getAdminDashboardAction = async (input?: DashboardInput): Promise<AppDashboardData> => {
  await requireAdmin();
  const filters = parseInput(input);
  const period = resolveDashboardPeriod(filters);
  const userWhere = buildUserWhere(filters);
  const tournamentWhere = buildTournamentWhere(filters, period.from, period.to);
  const previousTournamentWhere = buildTournamentWhere(filters, period.previousFrom, period.previousTo);
  const previous = previousKeys(period);
  const [
    totalUsers,
    activeTournaments,
    finishedTournaments,
    previousFinishedTournaments,
    statusCounts,
    simulator,
    previousSimulator,
    userDates,
    previousUserDates,
    pendingRounds,
    overdueTournaments,
    { storeRanking, weekdayEntries },
  ] = await Promise.all([
    prisma.user.count({ where: userWhere }),
    prisma.tournament.count({ where: { ...tournamentWhere, status: "in_progress" } }),
    prisma.tournament.count({ where: { ...tournamentWhere, status: "finished" } }),
    prisma.tournament.count({ where: { ...previousTournamentWhere, status: "finished" } }),
    Promise.all((Object.keys(statusLabels) as Array<keyof typeof statusLabels>).map(async (status) => ({
      name: statusLabels[status],
      value: await prisma.tournament.count({ where: { ...tournamentWhere, status: status as TournamentStatus } }),
      color: statusColors[status],
    }))),
    getSimulatorReport({ ...filters, from: period.fromKey, to: period.toKey }),
    getSimulatorReport({ ...filters, from: previous.from, to: previous.to }),
    prisma.user.findMany({ where: { ...userWhere, createdAt: { gte: period.from, lte: period.to } }, select: { createdAt: true } }),
    prisma.user.findMany({ where: { ...userWhere, createdAt: { gte: period.previousFrom, lte: period.previousTo } }, select: { createdAt: true } }),
    prisma.round.count({ where: { startedAt: { not: null }, finishedAt: null, tournament: { status: "in_progress" } } }),
    prisma.tournament.count({ where: { status: "pending", date: { lt: new Date() } } }),
    getTournamentActivity(filters, period.from, period.to),
  ]);
  const userDateMap = new Map<string, number>();
  const previousUserDateMap = new Map<string, number>();
  userDates.forEach(({ createdAt }) => addToDateMap(userDateMap, createdAt));
  previousUserDates.forEach(({ createdAt }) => addToDateMap(previousUserDateMap, createdAt));
  const [activity, previousActivity] = await Promise.all([
    getActivityBySource(period.from, period.to, filters, simulator.playerUserIds ?? []),
    getActivityBySource(period.previousFrom, period.previousTo, filters, previousSimulator.playerUserIds ?? []),
  ]);
  const [activeUsers, previousActiveUsers] = await Promise.all([
    countUsersIn(filters, activity.ids),
    countUsersIn(filters, previousActivity.ids),
  ]);
  const retention = splitRetention(activity.ids, previousActivity.ids);
  const tournamentsTotal = statusCounts.reduce((sum, { value }) => sum + value, 0);
  const startedMatches = simulatorKpi(simulator, "Partidas iniciadas");
  const finishedMatches = simulatorKpi(simulator, "Partidas finalizadas");

  return {
    period: periodDto(period),
    updatedAt: new Date().toISOString(),
    kpis: [
      { label: "Usuarios totales", value: totalUsers, hint: "Cuentas registradas hoy" },
      compared("Usuarios nuevos", userDates.length, previousUserDates.length),
      compared("Usuarios activos", activeUsers, previousActiveUsers, {
        hint: "Torneos, mazos, likes, pase, compras o simulador",
      }),
      compared("Torneos finalizados", finishedTournaments, previousFinishedTournaments),
      { label: "Torneos en curso", value: activeTournaments, hint: "Creados en el periodo" },
      simulator.available && previousSimulator.available
        ? compared("Partidas finalizadas", finishedMatches, simulatorKpi(previousSimulator, "Partidas finalizadas"))
        : { label: "Partidas finalizadas", value: finishedMatches, hint: simulator.available ? undefined : "Simulador sin datos" },
    ],
    usersSeries: buildComparedDateSeries(period, userDateMap, previousUserDateMap),
    tournamentsByStatus: statusCounts,
    uniquePlayersByStore: storeRanking.map(({ store, uniquePlayers }) => ({ name: store, value: uniquePlayers })),
    storeRanking,
    activityBySource: activity.sources,
    weekdayEntries,
    activeUsersSplit: [
      { name: "Recurrentes", value: retention.returning },
      { name: "Nuevos activos", value: retention.fresh },
    ],
    rates: [
      {
        name: "Retención",
        value: retention.retentionRate,
        detail: `${retention.returning} de ${retention.previousTotal} activos del periodo anterior volvieron`,
      },
      {
        name: "Torneos",
        value: percentageOf(finishedTournaments, tournamentsTotal),
        detail: `${finishedTournaments} de ${tournamentsTotal} torneos del periodo finalizaron`,
      },
      {
        name: "Partidas",
        value: percentageOf(finishedMatches, startedMatches),
        detail: simulator.available
          ? `${finishedMatches} de ${startedMatches} partidas del simulador terminaron`
          : "Simulador sin datos",
      },
    ],
    simulatorSeries: simulator.matchesSeries,
    simulatorAvailable: simulator.available,
    alerts: [
      ...(pendingRounds > 0 ? [{ title: "Rondas pendientes", description: `${pendingRounds} ronda${pendingRounds === 1 ? "" : "s"} iniciada${pendingRounds === 1 ? "" : "s"} aún no ha${pendingRounds === 1 ? "" : "n"} sido finalizada${pendingRounds === 1 ? "" : "s"}.`, severity: "warning" as const }] : []),
      ...(overdueTournaments > 0 ? [{ title: "Torneos pendientes", description: `${overdueTournaments} torneo${overdueTournaments === 1 ? "" : "s"} tiene fecha pasada y sigue pendiente.`, severity: "critical" as const }] : []),
      ...(simulator.available ? [] : [{ title: "Simulador sin datos", description: simulator.error ?? "El reporte no está disponible.", severity: "warning" as const }]),
    ],
  };
};

const tournamentDashboardSelect = {
  id: true,
  title: true,
  date: true,
  createDate: true,
  finishedAt: true,
  format: true,
  status: true,
  storeId: true,
  store: { select: { name: true } },
  tournamentPlayers: { select: { id: true, userId: true, playerNickname: true, points: true } },
  tournamentRounds: {
    orderBy: { roundNumber: "asc" },
    take: 1,
    select: { startedAt: true },
  },
} satisfies Prisma.TournamentSelect;

type TournamentDashboardRow = Prisma.TournamentGetPayload<{ select: typeof tournamentDashboardSelect }>;

// Resumen que se calcula igual para el periodo y para el anterior.
const summarizeTournaments = (tournaments: TournamentDashboardRow[]) => {
  const started = tournaments.filter(({ status }) => status === "in_progress" || status === "finished").length;
  const finished = tournaments.filter(({ status }) => status === "finished").length;
  const entries = tournaments.reduce((sum, tournament) => sum + tournament.tournamentPlayers.length, 0);
  const uniquePlayers = new Set(tournaments.flatMap(({ tournamentPlayers }) => tournamentPlayers.map(({ userId }) => userId))).size;

  return {
    created: tournaments.length,
    started,
    finished,
    entries,
    uniquePlayers,
    average: tournaments.length ? Math.round((entries / tournaments.length) * 10) / 10 : 0,
    completion: tournaments.length === 0 ? 0 : Math.round((finished / tournaments.length) * 100),
  };
};

export const getAdminTournamentDashboardAction = async (input?: DashboardInput): Promise<TournamentDashboardData> => {
  await requireAdmin();
  const filters = parseInput(input);
  const period = resolveDashboardPeriod(filters);
  const where = buildTournamentWhere(filters, period.from, period.to);
  const selectedTournament = Boolean(filters.tournamentId);
  const [tournaments, previousTournaments] = await Promise.all([
    prisma.tournament.findMany({ where, select: tournamentDashboardSelect }),
    // Un torneo concreto no tiene periodo anterior con el que compararse.
    selectedTournament
      ? Promise.resolve([] as TournamentDashboardRow[])
      : prisma.tournament.findMany({
          where: buildTournamentWhere(filters, period.previousFrom, period.previousTo),
          select: tournamentDashboardSelect,
        }),
  ]);
  const statusBreakdown = (Object.keys(statusLabels) as Array<keyof typeof statusLabels>).map((status) => ({
    name: statusLabels[status],
    value: tournaments.filter((tournament) => tournament.status === status).length,
    color: statusColors[status],
  }));
  const formatBreakdown = (["Masters", "Elimination"] as const).map((format) => ({
    name: format === "Masters" ? "Masters" : "Eliminación",
    value: tournaments.filter((tournament) => tournament.format === format).length,
  }));
  const dateMap = new Map<string, number>();
  const previousDateMap = new Map<string, number>();
  const playersDateMap = new Map<string, number>();
  const durationByDate = new Map<string, { total: number; count: number }>();
  tournaments.forEach(({ createDate, tournamentPlayers }) => {
    addToDateMap(dateMap, createDate);
    addToDateMap(playersDateMap, createDate, tournamentPlayers.length);
  });
  previousTournaments.forEach(({ createDate }) => addToDateMap(previousDateMap, createDate));
  tournaments.forEach(({ createDate, finishedAt, status, tournamentRounds }) => {
    if (status !== "finished" || !finishedAt) return;
    const startedAt = tournamentRounds[0]?.startedAt ?? createDate;
    const durationMinutes = (finishedAt.getTime() - startedAt.getTime()) / 60_000;
    addToAverageDateMap(durationByDate, startedAt, durationMinutes);
  });
  const summary = summarizeTournaments(tournaments);
  const previousSummary = summarizeTournaments(previousTournaments);
  const kpi = (label: string, key: keyof typeof summary, extra: Partial<DashboardKpi> = {}): DashboardKpi =>
    selectedTournament
      ? { label, value: summary[key], ...extra }
      : compared(label, summary[key], previousSummary[key], extra);
  const playersRanking = selectedTournament
    ? (tournaments[0]?.tournamentPlayers ?? [])
        .map((player) => ({
          href: `/perfil/${encodeURIComponent(player.playerNickname)}`,
          name: player.playerNickname,
          value: player.points,
        }))
        .sort((first, second) => second.value - first.value || first.name.localeCompare(second.name))
    : [];
  const baseSeries = selectedTournament
    ? buildSparseDateSeries(dateMap)
    : buildComparedDateSeries(period, dateMap, previousDateMap);
  const playersByUser = new Map<string, { nickname: string; tournaments: number; points: number }>();
  tournaments.forEach(({ tournamentPlayers }) => {
    tournamentPlayers.forEach(({ userId, playerNickname, points }) => {
      const report = playersByUser.get(userId) ?? { nickname: playerNickname, tournaments: 0, points: 0 };
      report.tournaments += 1;
      report.points += points;
      playersByUser.set(userId, report);
    });
  });

  return {
    period: periodDto(period),
    updatedAt: new Date().toISOString(),
    kpis: [
      kpi("Torneos creados", "created"),
      kpi("Torneos finalizados", "finished"),
      kpi("Inscripciones", "entries", { hint: "Un jugador cuenta una vez por torneo" }),
      kpi("Jugadores únicos", "uniquePlayers"),
      kpi("Promedio por torneo", "average", { hint: "Inscripciones entre torneos creados" }),
      kpi("Finalización", "completion", { suffix: "%" }),
    ],
    createdSeries: baseSeries.map((point) => ({
      ...point,
      players: playersDateMap.get(point.date) ?? 0,
    })),
    averagePlayersSeries: baseSeries.map(({ date, label, value }) => ({
      date,
      label,
      value: value > 0 ? Math.round(((playersDateMap.get(date) ?? 0) / value) * 10) / 10 : 0,
    })),
    durationSeries:
      durationByDate.size === 0
        ? []
        : selectedTournament
          ? buildSparseAverageDateSeries(durationByDate)
          : buildAverageDateSeries(period, durationByDate),
    statusBreakdown,
    formatBreakdown,
    playersRanking,
    storeRanking: buildStoreRanking(tournaments),
    biggestTournaments: tournaments
      .map((tournament) => ({
        id: tournament.id,
        title: tournament.title,
        store: tournament.store.name,
        date: tournament.date.toISOString(),
        players: tournament.tournamentPlayers.length,
        status: statusLabels[tournament.status] ?? tournament.status,
      }))
      .sort((left, right) => right.players - left.players || left.title.localeCompare(right.title))
      .slice(0, 15),
    activePlayers: [...playersByUser.values()]
      .sort((left, right) => right.tournaments - left.tournaments || right.points - left.points || left.nickname.localeCompare(right.nickname))
      .slice(0, 15),
  };
};

// Limita un conjunto de ids a los usuarios que pasan los filtros del dashboard.
const scopeUserIds = async (filters: AdminDashboardFilters, ids: string[]) => {
  if (ids.length === 0) return [];
  const users = await prisma.user.findMany({
    where: { ...buildUserWhere(filters), id: { in: ids } },
    select: { id: true },
  });
  return users.map(({ id }) => id);
};

export const getAdminUserDashboardAction = async (input?: DashboardInput): Promise<UserDashboardData> => {
  await requireAdmin();
  const filters = parseInput(input);
  const period = resolveDashboardPeriod(filters);
  const userWhere = buildUserWhere(filters);
  const previous = previousKeys(period);
  const [total, users, previousUsers, roleGroups, statusGroups, tournamentUsers, previousTournamentUsers, simulatorReport, previousSimulatorReport] = await Promise.all([
    prisma.user.count({ where: userWhere }),
    prisma.user.findMany({ where: { ...userWhere, createdAt: { gte: period.from, lte: period.to } }, select: { id: true, createdAt: true } }),
    prisma.user.findMany({ where: { ...userWhere, createdAt: { gte: period.previousFrom, lte: period.previousTo } }, select: { createdAt: true } }),
    prisma.user.groupBy({ by: ["role"], where: userWhere, _count: { _all: true } }),
    prisma.user.groupBy({ by: ["status"], where: userWhere, _count: { _all: true } }),
    prisma.tournamentPlayer.findMany({ where: { createDate: { gte: period.from, lte: period.to } }, select: { userId: true } }),
    prisma.tournamentPlayer.findMany({ where: { createDate: { gte: period.previousFrom, lte: period.previousTo } }, select: { userId: true } }),
    getSimulatorReport({ ...filters, from: period.fromKey, to: period.toKey }),
    getSimulatorReport({ ...filters, from: previous.from, to: previous.to }),
  ]);
  const dateMap = new Map<string, number>();
  const previousDateMap = new Map<string, number>();
  users.forEach(({ createdAt }) => addToDateMap(dateMap, createdAt));
  previousUsers.forEach(({ createdAt }) => addToDateMap(previousDateMap, createdAt));
  const simulatorPlayerIds = simulatorReport.playerUserIds ?? [];
  const previousSimulatorPlayerIds = previousSimulatorReport.playerUserIds ?? [];
  const tournamentUserIds = [...new Set(tournamentUsers.map(({ userId }) => userId))];
  const previousTournamentUserIds = new Set(previousTournamentUsers.map(({ userId }) => userId));
  const [rawActiveIds, rawPreviousActiveIds] = await Promise.all([
    getActiveUserIds(period.from, period.to, filters, simulatorPlayerIds),
    getActiveUserIds(period.previousFrom, period.previousTo, filters, previousSimulatorPlayerIds),
  ]);
  const [activeIds, previousActiveIds, simulatorUsers, previousSimulatorUsers, veteranPlayers] = await Promise.all([
    scopeUserIds(filters, rawActiveIds),
    scopeUserIds(filters, rawPreviousActiveIds),
    prisma.user.count({ where: { ...userWhere, id: { in: simulatorPlayerIds } } }),
    prisma.user.count({ where: { ...userWhere, id: { in: previousSimulatorPlayerIds } } }),
    // Quienes jugaron en el periodo y ya habían jugado algún torneo antes.
    tournamentUserIds.length === 0
      ? Promise.resolve([] as Array<{ userId: string }>)
      : prisma.tournamentPlayer.findMany({
          where: { userId: { in: tournamentUserIds }, createDate: { lt: period.from } },
          distinct: ["userId"],
          select: { userId: true },
        }),
  ]);
  const split = splitRetention(activeIds, previousActiveIds);
  const activeSet = new Set(activeIds);
  const activated = users.filter(({ id }) => activeSet.has(id)).length;
  const combined = new Set([...tournamentUserIds, ...simulatorPlayerIds]);
  const simulatorComparable = simulatorReport.available && previousSimulatorReport.available;

  const roleColors: Record<string, string> = {
    store: "#f59e0b",
    admin: "#38bdf8",
    player: "#a855f7",
    news: "#22c55e",
    creator: "#ec4899",
  };
  const roleLabels: Record<string, string> = {
    store: "Tienda",
    admin: "Admin",
    player: "Jugador",
    news: "Noticias",
    creator: "Creador",
  };
  const userStatusLabels: Record<string, string> = {
    active: "Activos",
    inactive: "Inactivos",
    banned: "Baneados",
  };
  const roleFallbackColors = ["#f97316", "#06b6d4", "#ec4899", "#84cc16"];
  const userStatusColors: Record<string, string> = {
    active: "#22c55e",
    inactive: "#f59e0b",
    banned: "#ef4444",
  };

  return {
    period: periodDto(period),
    updatedAt: new Date().toISOString(),
    kpis: [
      { label: "Usuarios totales", value: total, hint: "Cuentas registradas hoy" },
      compared("Nuevos usuarios", users.length, previousUsers.length),
      compared("Usuarios con actividad", activeIds.length, previousActiveIds.length, {
        hint: "Torneos, mazos, likes, pase, compras o simulador",
      }),
      compared("Participantes en torneos", tournamentUserIds.length, previousTournamentUserIds.size),
      simulatorComparable
        ? compared("Usuarios del simulador", simulatorUsers, previousSimulatorUsers)
        : { label: "Usuarios del simulador", value: simulatorUsers, hint: simulatorReport.available ? undefined : "Simulador sin datos" },
      {
        label: "Retención",
        value: split.retentionRate,
        suffix: "%",
        hint: `${split.returning} de ${split.previousTotal} activos del periodo anterior volvieron`,
      },
    ],
    registrationsSeries: buildComparedDateSeries(period, dateMap, previousDateMap),
    roleBreakdown: roleGroups.map(({ role, _count }, index) => ({ name: roleLabels[role] ?? role, value: _count._all, color: roleColors[role] ?? roleFallbackColors[index % roleFallbackColors.length] })),
    statusBreakdown: statusGroups.map(({ status, _count }) => ({ name: userStatusLabels[status] ?? status, value: _count._all, color: userStatusColors[status] ?? "#a78bfa" })),
    activityBreakdown: [
      { name: "Torneos", value: tournamentUserIds.length, color: "#f59e0b" },
      { name: "Simulador", value: simulatorUsers, color: "#22c55e" },
      { name: "Torneos o simulador", value: combined.size, color: "#a855f7" },
    ],
    retention: {
      ...split,
      registered: users.length,
      activated,
      activationRate: percentageOf(activated, users.length),
      tournamentNewcomers: tournamentUserIds.length - veteranPlayers.length,
      tournamentReturning: veteranPlayers.length,
    },
  };
};

export const getAdminPvDashboardAction = async (input?: DashboardInput): Promise<PvDashboardData> => {
  await requireAdmin();
  const filters = parseInput(input);
  const period = resolveDashboardPeriod(filters);
  const userWhere = buildUserWhere(filters);
  const range = { gte: period.previousFrom, lte: period.to };
  // Una sola lectura cubre el periodo y el anterior; se separan en memoria.
  const [users, adjustments, claims] = await Promise.all([
    prisma.user.findMany({
      where: userWhere,
      select: {
        nickname: true,
        victoryPoints: true,
        role: true,
      },
      orderBy: [{ victoryPoints: "desc" }, { nickname: "asc" }],
    }),
    prisma.victoryPointAdjustment.findMany({
      where: { createdAt: range, user: userWhere },
      select: { amount: true, createdAt: true },
    }),
    prisma.battlePassClaim.findMany({
      where: { claimedAt: range, rewardType: "PV", user: userWhere },
      select: { claimedAt: true, victoryPointsAwarded: true },
    }),
  ]);

  const isCurrent = (date: Date) => date >= period.from;
  const balances = users.map((user) => user.victoryPoints ?? 0);
  const totalPv = sumValues(balances);
  const usersWithPv = balances.filter((value) => value > 0).length;
  const averagePv = users.length ? Math.round((totalPv / users.length) * 10) / 10 : 0;
  const movementByDate = new Map<string, number>();
  const previousMovementByDate = new Map<string, number>();
  let manualNet = 0;
  let previousManualNet = 0;
  let battlePassPv = 0;
  let previousBattlePassPv = 0;

  adjustments.forEach(({ amount, createdAt }) => {
    if (isCurrent(createdAt)) {
      manualNet += amount;
      addToDateMap(movementByDate, createdAt, amount);
    } else {
      previousManualNet += amount;
      addToDateMap(previousMovementByDate, createdAt, amount);
    }
  });
  claims.forEach(({ victoryPointsAwarded, claimedAt }) => {
    const amount = victoryPointsAwarded ?? 0;
    if (isCurrent(claimedAt)) {
      battlePassPv += amount;
      addToDateMap(movementByDate, claimedAt, amount);
    } else {
      previousBattlePassPv += amount;
      addToDateMap(previousMovementByDate, claimedAt, amount);
    }
  });

  const distributionDefinitions = [
    { name: "0 PV", min: 0, max: 0 },
    { name: "1–9 PV", min: 1, max: 9 },
    { name: "10–24 PV", min: 10, max: 24 },
    { name: "25–49 PV", min: 25, max: 49 },
    { name: "50–99 PV", min: 50, max: 99 },
    { name: "100+ PV", min: 100, max: Number.POSITIVE_INFINITY },
  ];
  const distribution = distributionDefinitions.map(({ name, min, max }) => ({
    name,
    value: balances.filter((value) => value >= min && value <= max).length,
  }));
  const topTenShare = percentageOf(sumValues(balances.slice(0, 10)), totalPv);

  return {
    period: periodDto(period),
    updatedAt: new Date().toISOString(),
    kpis: [
      { label: "PV en circulación", value: totalPv, hint: "Saldo actual de todos los usuarios" },
      { label: "Usuarios con PV", value: usersWithPv, hint: `${percentageOf(usersWithPv, users.length)}% de los usuarios` },
      { label: "PV promedio por usuario", value: averagePv },
      { label: "Concentración top 10", value: topTenShare, suffix: "%", hint: "Parte del total en los 10 mayores saldos" },
      compared("Ajustes manuales netos", manualNet, previousManualNet, { suffix: " PV" }),
      compared("PV reclamados del pase", battlePassPv, previousBattlePassPv, { suffix: " PV" }),
    ],
    movementsSeries: buildComparedDateSeries(period, movementByDate, previousMovementByDate),
    topPlayersAverageSeries: buildTopPlayersAverageSeries(balances),
    distribution,
    topUsers: users
      .filter((user) => (user.victoryPoints ?? 0) > 0)
      .slice(0, 20)
      .map((user) => ({
        name: user.nickname,
        value: user.victoryPoints ?? 0,
        role: user.role,
        share: percentageOf(user.victoryPoints ?? 0, totalPv),
      })),
  };
};

export const getAdminSimulatorDashboardAction = async (input?: DashboardInput) => {
  await requireAdmin();
  const filters = parseInput(input);
  const period = resolveDashboardPeriod(filters);
  return getSimulatorReport({ ...filters, from: period.fromKey, to: period.toKey });
};

export const getAdminDashboardOptionsAction = async () => {
  await requireAdmin();
  const stores = await prisma.store.findMany({ select: { id: true, name: true }, orderBy: { name: "asc" } });
  return stores;
};

export const getAdminTournamentDashboardOptionsAction = async () => {
  await requireAdmin();
  const tournaments = await prisma.tournament.findMany({
    select: { id: true, title: true, date: true, status: true },
    orderBy: [{ date: "desc" }, { title: "asc" }],
  });

  return tournaments.map((tournament) => ({
    ...tournament,
    date: tournament.date.toISOString(),
  }));
};
