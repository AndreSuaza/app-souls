"use server";

import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { PLAYER_ROLES } from "@/models/roles.models";
import {
  ensureActiveCompetitiveSeason,
  startOfUtcDay,
  winrateFromStats,
} from "@/lib/competitive-season";
import {
  CompetitiveSeasonCreateSchema,
  CompetitiveSeasonDashboardSchema,
  CompetitiveSeasonIdSchema,
  CompetitiveSeasonUpdateSchema,
} from "@/schemas";
import { getTopCutPvByPlayerId, isSwissStage, isTopCutTournamentType } from "@/logic";
import type { Prisma } from "@prisma/client";

const requireAdmin = async () => {
  const session = await auth();
  if (!session?.user?.idd || session.user.role !== "admin") {
    throw new Error("No tienes permisos para administrar temporadas.");
  }
  return { adminId: session.user.idd };
};

const dateToString = (value: Date | null | undefined) =>
  value ? value.toISOString() : null;

const mapSeason = (season: {
  id: string;
  seasonNumber: number;
  name: string;
  description: string | null;
  status: "DRAFT" | "ACTIVE" | "CLOSED";
  startsAt: Date | null;
  endsAt: Date | null;
  activatedAt: Date | null;
  closedAt: Date | null;
  isTransition: boolean;
  createdAt: Date;
}) => ({
  id: season.id,
  seasonNumber: season.seasonNumber,
  name: season.name,
  description: season.description,
  status: season.status,
  startsAt: dateToString(season.startsAt),
  endsAt: dateToString(season.endsAt),
  activatedAt: dateToString(season.activatedAt),
  closedAt: dateToString(season.closedAt),
  isTransition: season.isTransition,
  createdAt: season.createdAt.toISOString(),
});

const seasonSelect = {
  id: true,
  seasonNumber: true,
  name: true,
  description: true,
  status: true,
  startsAt: true,
  endsAt: true,
  activatedAt: true,
  closedAt: true,
  isTransition: true,
  createdAt: true,
} satisfies Prisma.CompetitiveSeasonSelect;

export const listCompetitiveSeasonsAction = async () => {
  await requireAdmin();
  const seasons = await prisma.competitiveSeason.findMany({
    select: seasonSelect,
    orderBy: { seasonNumber: "desc" },
  });
  return seasons.map(mapSeason);
};

export const createCompetitiveSeasonAction = async (input: unknown) => {
  const { adminId } = await requireAdmin();
  const parsed = CompetitiveSeasonCreateSchema.parse(input);
  const season = await prisma.$transaction(async (tx) => {
    const latest = await tx.competitiveSeason.findFirst({
      orderBy: { seasonNumber: "desc" },
      select: { seasonNumber: true },
    });
    const seasonNumber = Math.max(1, (latest?.seasonNumber ?? 0) + 1);
    return tx.competitiveSeason.create({
      data: {
        seasonNumber,
        name: parsed.name,
        description: parsed.description || null,
        startsAt: parsed.startsAt ?? null,
        endsAt: parsed.endsAt ?? null,
        createdById: adminId,
        status: "DRAFT",
      },
      select: seasonSelect,
    });
  });
  return { ok: true, season: mapSeason(season) };
};

export const updateCompetitiveSeasonAction = async (input: unknown) => {
  await requireAdmin();
  const parsed = CompetitiveSeasonUpdateSchema.parse(input);
  const existing = await prisma.competitiveSeason.findUnique({
    where: { id: parsed.seasonId },
    select: { status: true },
  });
  if (!existing) throw new Error("Temporada no encontrada.");
  if (existing.status === "CLOSED") {
    throw new Error("Las temporadas cerradas son inmutables.");
  }
  const season = await prisma.competitiveSeason.update({
    where: { id: parsed.seasonId },
    data: {
      name: parsed.name,
      description: parsed.description || null,
      startsAt: parsed.startsAt ?? null,
      endsAt: parsed.endsAt ?? null,
    },
    select: seasonSelect,
  });
  return { ok: true, season: mapSeason(season) };
};

export const activateCompetitiveSeasonAction = async (input: unknown) => {
  await requireAdmin();
  const { seasonId } = CompetitiveSeasonIdSchema.parse(input);
  const season = await prisma.$transaction(async (tx) => {
    const target = await tx.competitiveSeason.findUnique({
      where: { id: seasonId },
      select: { id: true, seasonNumber: true, status: true, isTransition: true },
    });
    if (!target) throw new Error("Temporada no encontrada.");
    if (target.isTransition || target.status !== "DRAFT") {
      throw new Error("Solo puedes activar una temporada en borrador.");
    }
    const active = await tx.competitiveSeason.findFirst({
      where: { status: "ACTIVE" },
      select: { id: true },
    });
    if (active) throw new Error("Ya existe una temporada activa. Ciérrala antes de activar otra.");
    return tx.competitiveSeason.update({
      where: { id: seasonId },
      data: {
        status: "ACTIVE",
        startsAt: new Date(),
        activatedAt: new Date(),
      },
      select: seasonSelect,
    });
  });
  return { ok: true, season: mapSeason(season) };
};

type SeasonUser = {
  id: string;
  nickname: string;
  name: string | null;
  lastname: string | null;
  eloPoints: number;
  victoryPoints: number;
  matchesPlayed: number;
  tournamentsPlayed: number;
};

const rankUsers = (users: SeasonUser[]) => {
  const byElo = [...users].sort((a, b) => b.eloPoints - a.eloPoints || b.victoryPoints - a.victoryPoints || a.nickname.localeCompare(b.nickname));
  const byPv = [...users].sort((a, b) => b.victoryPoints - a.victoryPoints || b.eloPoints - a.eloPoints || a.nickname.localeCompare(b.nickname));
  const eloRanks = new Map(byElo.map((user, index) => [user.id, index + 1]));
  const pvRanks = new Map(byPv.map((user, index) => [user.id, index + 1]));
  return users.map((user) => ({
    ...user,
    eloRank: eloRanks.get(user.id) ?? null,
    victoryPointsRank: pvRanks.get(user.id) ?? null,
    winrate: winrateFromStats(user.eloPoints, user.matchesPlayed),
  }));
};

type SeasonMetricRows = {
  dailyData: Array<{
    seasonId: string;
    date: Date;
    tournaments: number;
    matches: number;
    activePlayers: number;
    pvAwarded: number;
    pvAdjusted: number;
    pvSpent: number;
  }>;
  storeData: Array<{
    seasonId: string;
    storeId: string;
    storeName: string;
    city: string;
    tournaments: number;
    matches: number;
    uniquePlayers: number;
    pvAwarded: number;
  }>;
  generatedAt: string;
};

const collectSeasonMetricRows = async (
  db: Prisma.TransactionClient | typeof prisma,
  seasonId: string,
  now: Date,
) => {
  const [tournaments, claims, adjustments, purchases] = await Promise.all([
    db.tournament.findMany({
      where: { competitiveSeasonId: seasonId, status: "finished" },
      select: {
        date: true,
        storeId: true,
        store: { select: { name: true, city: true } },
        tournamentPlayers: { select: { userId: true } },
        typeTournament: { select: { name: true } },
        tournamentRounds: {
          select: {
            stage: true,
            matches: { select: { player1Id: true, player2Id: true, result: true } },
          },
        },
      },
    }),
    db.battlePassClaim.findMany({
      where: { competitiveSeasonId: seasonId },
      select: { claimedAt: true, victoryPointsAwarded: true },
    }),
    db.victoryPointAdjustment.findMany({
      where: { competitiveSeasonId: seasonId },
      select: { createdAt: true, amount: true },
    }),
    db.avatarPurchase.findMany({
      where: { competitiveSeasonId: seasonId },
      select: { createdAt: true, pricePaid: true },
    }),
  ]);

  const daily = new Map<string, { date: Date; tournaments: number; matches: number; activePlayers: Set<string>; pvAwarded: number; pvAdjusted: number; pvSpent: number }>();
  const stores = new Map<string, { storeId: string; storeName: string; city: string; tournaments: number; matches: number; players: Set<string>; pvAwarded: number }>();
  const getDaily = (date: Date) => {
    const day = startOfUtcDay(date);
    const key = day.toISOString();
    const current = daily.get(key) ?? { date: day, tournaments: 0, matches: 0, activePlayers: new Set<string>(), pvAwarded: 0, pvAdjusted: 0, pvSpent: 0 };
    daily.set(key, current);
    return current;
  };
  for (const tournament of tournaments) {
    const metric = getDaily(tournament.date);
    metric.tournaments += 1;
    const store = stores.get(tournament.storeId) ?? { storeId: tournament.storeId, storeName: tournament.store.name, city: tournament.store.city, tournaments: 0, matches: 0, players: new Set<string>(), pvAwarded: 0 };
    store.tournaments += 1;
    for (const player of tournament.tournamentPlayers) {
      metric.activePlayers.add(player.userId);
      store.players.add(player.userId);
    }
    let tournamentPv = 0;
    for (const round of tournament.tournamentRounds) {
      metric.matches += round.matches.length;
      store.matches += round.matches.length;
      for (const match of round.matches) {
        if (match.result === "P1" || match.result === "P2") tournamentPv += 1;
      }
    }
    if (isTopCutTournamentType(tournament.typeTournament.name)) {
      try {
        const topCut = getTopCutPvByPlayerId(tournament.tournamentRounds.filter((round) => !isSwissStage(round.stage)));
        tournamentPv += Array.from(topCut.values()).reduce((sum, value) => sum + value, 0);
      } catch {
        // Un bracket incompleto no debe impedir cerrar una temporada ya existente.
      }
    }
    metric.pvAwarded += tournamentPv;
    store.pvAwarded += tournamentPv;
    stores.set(tournament.storeId, store);
  }
  for (const claim of claims) {
    getDaily(claim.claimedAt).pvAwarded += claim.victoryPointsAwarded ?? 0;
  }
  for (const adjustment of adjustments) {
    getDaily(adjustment.createdAt).pvAdjusted += adjustment.amount;
  }
  for (const purchase of purchases) {
    getDaily(purchase.createdAt).pvSpent += purchase.pricePaid;
  }
  const dailyData: SeasonMetricRows["dailyData"] = Array.from(daily.values()).map((metric) => ({
    seasonId,
    date: metric.date,
    tournaments: metric.tournaments,
    matches: metric.matches,
    activePlayers: metric.activePlayers.size,
    pvAwarded: metric.pvAwarded,
    pvAdjusted: metric.pvAdjusted,
    pvSpent: metric.pvSpent,
  }));
  const storeData: SeasonMetricRows["storeData"] = Array.from(stores.values()).map((store) => ({
    seasonId,
    storeId: store.storeId,
    storeName: store.storeName,
    city: store.city,
    tournaments: store.tournaments,
    matches: store.matches,
    uniquePlayers: store.players.size,
    pvAwarded: store.pvAwarded,
  }));
  return { dailyData, storeData, generatedAt: now.toISOString() } satisfies SeasonMetricRows;
};

export const closeCompetitiveSeasonAction = async (input: unknown) => {
  const { adminId } = await requireAdmin();
  const { seasonId } = CompetitiveSeasonIdSchema.parse(input);
  const current = await prisma.competitiveSeason.findUnique({
    where: { id: seasonId },
    select: { status: true, isTransition: true },
  });
  if (!current) throw new Error("Temporada no encontrada.");
  if (current.isTransition || current.status !== "ACTIVE") throw new Error("Solo puedes cerrar la temporada activa.");
  const now = new Date();
  const metricRows = await collectSeasonMetricRows(prisma, seasonId, now);
  const season = await prisma.$transaction(async (tx) => {
    const target = await tx.competitiveSeason.findUnique({
      where: { id: seasonId },
      select: { id: true, seasonNumber: true, status: true, isTransition: true },
    });
    if (!target) throw new Error("Temporada no encontrada.");
    if (target.isTransition || target.status !== "ACTIVE") throw new Error("Solo puedes cerrar la temporada activa.");
    const users = await tx.user.findMany({
      where: { role: { in: PLAYER_ROLES } },
      select: { id: true, nickname: true, name: true, lastname: true, eloPoints: true, victoryPoints: true, matchesPlayed: true, tournamentsPlayed: true },
    });
    const ranked = rankUsers(users);
    if (ranked.length > 0) {
      await tx.competitiveSeasonPlayerSnapshot.createMany({
        data: ranked.map((user) => ({
          seasonId,
          userId: user.id,
          nickname: user.nickname,
          name: user.name,
          lastname: user.lastname,
          eloPoints: user.eloPoints,
          victoryPoints: user.victoryPoints,
          matchesPlayed: user.matchesPlayed,
          tournamentsPlayed: user.tournamentsPlayed,
          winrate: user.winrate,
          eloRank: user.eloRank,
          victoryPointsRank: user.victoryPointsRank,
        })),
      });
      // Conserva también el histórico legado que todavía consume la tienda de cosméticos.
      await tx.eloSeasonHistory.createMany({
        data: ranked.map((user) => ({
          userId: user.id,
          eloPoints: user.eloPoints,
          matchesPlayed: user.matchesPlayed,
          winrate: user.winrate,
          seasonNumber: target.seasonNumber,
        })),
      });
    }
    await tx.competitiveSeasonDailyMetric.deleteMany({ where: { seasonId } });
    if (metricRows.dailyData.length > 0) {
      await tx.competitiveSeasonDailyMetric.createMany({ data: metricRows.dailyData });
    }
    await tx.competitiveSeasonStoreMetric.deleteMany({ where: { seasonId } });
    if (metricRows.storeData.length > 0) {
      await tx.competitiveSeasonStoreMetric.createMany({ data: metricRows.storeData });
    }
    await tx.user.updateMany({ where: { role: { in: PLAYER_ROLES } }, data: { eloPoints: 0, victoryPoints: 0, matchesPlayed: 0, tournamentsPlayed: 0 } });
    return tx.competitiveSeason.update({
      where: { id: seasonId },
      data: { status: "CLOSED", closedAt: now, endsAt: now, closedById: adminId },
      select: seasonSelect,
    });
  }, {
    maxWait: 10_000,
    timeout: 30_000,
  });
  return { ok: true, season: mapSeason(season) };
};

export const restartCompetitiveSeasonAction = async (input: unknown) => {
  const { seasonId } = CompetitiveSeasonIdSchema.parse(input);
  await closeCompetitiveSeasonAction({ seasonId });
  return createCompetitiveSeasonAction({ name: "Nueva temporada", description: "Temporada creada después del cierre anterior." });
};

const rankingUserSelect = {
  id: true,
  nickname: true,
  name: true,
  lastname: true,
  eloPoints: true,
  victoryPoints: true,
  matchesPlayed: true,
  tournamentsPlayed: true,
} satisfies Prisma.UserSelect;

const rankingSnapshotSelect = {
  userId: true,
  nickname: true,
  name: true,
  lastname: true,
  eloPoints: true,
  victoryPoints: true,
  matchesPlayed: true,
  tournamentsPlayed: true,
  winrate: true,
  eloRank: true,
  victoryPointsRank: true,
} satisfies Prisma.CompetitiveSeasonPlayerSnapshotSelect;

const activeRankingOrderBy = (
  sort: "eloRank" | "nickname" | "eloPoints" | "victoryPoints" | "matchesPlayed" | "winrate",
  direction: "asc" | "desc",
): Prisma.UserOrderByWithRelationInput[] => {
  if (sort === "nickname") return [{ nickname: direction }, { id: "asc" }];
  if (sort === "victoryPoints") return [{ victoryPoints: direction }, { eloPoints: direction }, { nickname: "asc" }];
  if (sort === "matchesPlayed") return [{ matchesPlayed: direction }, { eloPoints: "desc" }, { nickname: "asc" }];
  if (sort === "winrate") return [{ eloPoints: direction }, { matchesPlayed: direction }, { nickname: "asc" }];
  const pointsDirection = sort === "eloRank" ? (direction === "asc" ? "desc" : "asc") : direction;
  return [{ eloPoints: pointsDirection }, { victoryPoints: pointsDirection }, { nickname: "asc" }];
};

const historicalRankingOrderBy = (
  sort: "eloRank" | "nickname" | "eloPoints" | "victoryPoints" | "matchesPlayed" | "winrate",
  direction: "asc" | "desc",
): Prisma.CompetitiveSeasonPlayerSnapshotOrderByWithRelationInput[] => {
  if (sort === "nickname") return [{ nickname: direction }, { userId: "asc" }];
  if (sort === "victoryPoints") return [{ victoryPoints: direction }, { eloPoints: direction }, { nickname: "asc" }];
  if (sort === "matchesPlayed") return [{ matchesPlayed: direction }, { eloPoints: "desc" }, { nickname: "asc" }];
  if (sort === "winrate") return [{ winrate: direction }, { eloPoints: "desc" }, { nickname: "asc" }];
  const pointsDirection = sort === "eloRank" ? (direction === "asc" ? "asc" : "desc") : direction;
  return [{ eloPoints: pointsDirection }, { victoryPoints: pointsDirection }, { nickname: "asc" }];
};

const mapActiveRankingUser = (user: {
  id: string;
  nickname: string;
  name: string | null;
  lastname: string | null;
  eloPoints: number;
  victoryPoints: number;
  matchesPlayed: number;
  tournamentsPlayed: number;
}) => ({
  id: user.id,
  nickname: user.nickname,
  name: user.name,
  lastname: user.lastname,
  eloPoints: user.eloPoints,
  victoryPoints: user.victoryPoints,
  matchesPlayed: user.matchesPlayed,
  tournamentsPlayed: user.tournamentsPlayed,
  winrate: winrateFromStats(user.eloPoints, user.matchesPlayed),
  eloRank: null,
  victoryPointsRank: null,
});

const mapHistoricalRankingUser = (snapshot: {
  userId: string;
  nickname: string;
  name: string | null;
  lastname: string | null;
  eloPoints: number;
  victoryPoints: number;
  matchesPlayed: number;
  tournamentsPlayed: number;
  winrate: number;
  eloRank: number | null;
  victoryPointsRank: number | null;
}) => ({
  id: snapshot.userId,
  nickname: snapshot.nickname,
  name: snapshot.name,
  lastname: snapshot.lastname,
  eloPoints: snapshot.eloPoints,
  victoryPoints: snapshot.victoryPoints,
  matchesPlayed: snapshot.matchesPlayed,
  tournamentsPlayed: snapshot.tournamentsPlayed,
  winrate: snapshot.winrate,
  eloRank: snapshot.eloRank,
  victoryPointsRank: snapshot.victoryPointsRank,
});

const findActiveUsersByWinrate = async (direction: "asc" | "desc", skip: number, take: number) => {
  const sortDirection = direction === "asc" ? 1 : -1;
  const rows = await prisma.user.aggregateRaw({
    pipeline: [
      { $match: { role: { $in: PLAYER_ROLES } } },
      {
        $addFields: {
          _rankingWinrate: {
            $cond: [
              { $gt: ["$matchesPlayed", 0] },
              { $divide: ["$eloPoints", "$matchesPlayed"] },
              0,
            ],
          },
        },
      },
      { $sort: { _rankingWinrate: sortDirection, nickname: 1 } },
      { $skip: skip },
      { $limit: take },
      {
        $project: {
          id: { $toString: "$_id" },
          nickname: 1,
          name: 1,
          lastname: 1,
          eloPoints: 1,
          victoryPoints: 1,
          matchesPlayed: 1,
          tournamentsPlayed: 1,
        },
      },
    ] as Prisma.InputJsonValue[],
  });
  return (Array.isArray(rows) ? rows : []).map((row) => mapActiveRankingUser({
    id: String(row.id),
    nickname: String(row.nickname ?? ""),
    name: typeof row.name === "string" ? row.name : null,
    lastname: typeof row.lastname === "string" ? row.lastname : null,
    eloPoints: Number(row.eloPoints ?? 0),
    victoryPoints: Number(row.victoryPoints ?? 0),
    matchesPlayed: Number(row.matchesPlayed ?? 0),
    tournamentsPlayed: Number(row.tournamentsPlayed ?? 0),
  }));
};

export type CompetitiveSeasonDashboard = Awaited<ReturnType<typeof getCompetitiveSeasonDashboardAction>>;

export const getCompetitiveSeasonDashboardAction = async (input: unknown) => {
  await requireAdmin();
  const parsed = CompetitiveSeasonDashboardSchema.parse(input);
  const seasonId = parsed.seasonId;
  const rankingPage = parsed.rankingPage ?? 1;
  const rankingPageSize = 10;
  const rankingSort = parsed.rankingSort ?? "eloPoints";
  const rankingDirection = parsed.rankingDirection ?? "desc";
  const season = await prisma.competitiveSeason.findUnique({ where: { id: seasonId }, select: seasonSelect });
  if (!season) throw new Error("Temporada no encontrada.");
  const isHistorical = season.status === "CLOSED";
  const tournamentWhere = { competitiveSeasonId: seasonId };
  const rankingOffset = (rankingPage - 1) * rankingPageSize;
  const activeRankingQuery = rankingSort === "winrate"
    ? findActiveUsersByWinrate(rankingDirection, rankingOffset, rankingPageSize)
    : prisma.user.findMany({ where: { role: { in: PLAYER_ROLES } }, select: rankingUserSelect, orderBy: activeRankingOrderBy(rankingSort, rankingDirection), skip: rankingOffset, take: rankingPageSize }).then((users) => users.map(mapActiveRankingUser));
  const historicalRankingQuery = prisma.competitiveSeasonPlayerSnapshot.findMany({ where: { seasonId }, select: rankingSnapshotSelect, orderBy: historicalRankingOrderBy(rankingSort, rankingDirection), skip: rankingOffset, take: rankingPageSize }).then((snapshots) => snapshots.map(mapHistoricalRankingUser));
  const topPlayersQuery = isHistorical
    ? prisma.competitiveSeasonPlayerSnapshot.findMany({ where: { seasonId }, select: rankingSnapshotSelect, orderBy: [{ eloPoints: "desc" }, { victoryPoints: "desc" }, { nickname: "asc" }], take: 10 }).then((snapshots) => snapshots.map(mapHistoricalRankingUser))
    : prisma.user.findMany({ where: { role: { in: PLAYER_ROLES } }, select: rankingUserSelect, orderBy: [{ eloPoints: "desc" }, { victoryPoints: "desc" }, { nickname: "asc" }], take: 10 }).then((users) => users.map(mapActiveRankingUser));
  const topPvPlayersQuery = isHistorical
    ? prisma.competitiveSeasonPlayerSnapshot.findMany({ where: { seasonId }, select: rankingSnapshotSelect, orderBy: [{ victoryPoints: "desc" }, { eloPoints: "desc" }, { nickname: "asc" }], take: 10 }).then((snapshots) => snapshots.map(mapHistoricalRankingUser))
    : prisma.user.findMany({ where: { role: { in: PLAYER_ROLES } }, select: rankingUserSelect, orderBy: [{ victoryPoints: "desc" }, { eloPoints: "desc" }, { nickname: "asc" }], take: 10 }).then((users) => users.map(mapActiveRankingUser));
  const [rankingRows, rankingTotal, topPlayers, topPvPlayers, tournamentMetrics, daily, stores, claims, adjustments, purchases] = await Promise.all([
    isHistorical ? historicalRankingQuery : activeRankingQuery,
    isHistorical ? prisma.competitiveSeasonPlayerSnapshot.count({ where: { seasonId } }) : prisma.user.count({ where: { role: { in: PLAYER_ROLES } } }),
    topPlayersQuery,
    topPvPlayersQuery,
    prisma.tournament.findMany({ where: tournamentWhere, select: { date: true, status: true, store: { select: { name: true, city: true } }, tournamentPlayers: { select: { userId: true } }, tournamentRounds: { select: { matches: { select: { result: true } } } } } }),
    prisma.competitiveSeasonDailyMetric.findMany({ where: { seasonId }, orderBy: { date: "asc" } }),
    prisma.competitiveSeasonStoreMetric.findMany({ where: { seasonId }, orderBy: [{ tournaments: "desc" }, { storeName: "asc" }] }),
    prisma.battlePassClaim.aggregate({ where: { competitiveSeasonId: seasonId }, _sum: { victoryPointsAwarded: true } }),
    prisma.victoryPointAdjustment.aggregate({ where: { competitiveSeasonId: seasonId }, _sum: { amount: true } }),
    prisma.avatarPurchase.aggregate({ where: { competitiveSeasonId: seasonId }, _sum: { pricePaid: true } }),
  ]);
  const rankingTotalPages = Math.max(1, Math.ceil(rankingTotal / rankingPageSize));
  const currentRankingPage = Math.min(rankingPage, rankingTotalPages);
  const ranking = rankingRows.map((player, index) => ({ ...player, position: rankingOffset + index + 1 }));
  const totalMatches = daily.length > 0
    ? daily.reduce((sum, metric) => sum + metric.matches, 0)
    : tournamentMetrics.reduce((total, tournament) => total + tournament.tournamentRounds.reduce((sum, round) => sum + round.matches.length, 0), 0);
  const totalTournaments = daily.length > 0
    ? daily.reduce((sum, metric) => sum + metric.tournaments, 0)
    : tournamentMetrics.filter((tournament) => tournament.status === "finished").length;
  const tournamentPv = tournamentMetrics.reduce((total, tournament) => total + tournament.tournamentRounds.reduce((sum, round) => sum + round.matches.filter((match) => match.result === "P1" || match.result === "P2").length, 0), 0);
  const pvAwarded = daily.length > 0
    ? daily.reduce((sum, metric) => sum + metric.pvAwarded, 0)
    : (claims._sum.victoryPointsAwarded ?? 0) + tournamentPv;
  const liveStores = new Map<string, { storeName: string; city: string; tournaments: number; matches: number; uniquePlayers: Set<string> }>();
  for (const tournament of tournamentMetrics) {
    const key = `${tournament.store.name}-${tournament.store.city}`;
    const store = liveStores.get(key) ?? { storeName: tournament.store.name, city: tournament.store.city, tournaments: 0, matches: 0, uniquePlayers: new Set<string>() };
    store.tournaments += tournament.status === "finished" ? 1 : 0;
    store.matches += tournament.tournamentRounds.reduce((sum, round) => sum + round.matches.length, 0);
    tournament.tournamentPlayers.forEach((player) => store.uniquePlayers.add(player.userId));
    liveStores.set(key, store);
  }
  const storeRows = stores.length > 0
    ? stores.map((store) => ({ storeName: store.storeName, city: store.city, tournaments: store.tournaments, matches: store.matches, uniquePlayers: store.uniquePlayers, pvAwarded: store.pvAwarded }))
    : Array.from(liveStores.values()).map((store) => ({ ...store, uniquePlayers: store.uniquePlayers.size, pvAwarded: 0 }));
  const liveDaily = new Map<string, { date: Date; tournaments: number; matches: number; activePlayers: Set<string> }>();
  for (const tournament of tournamentMetrics) {
    if (tournament.status !== "finished") continue;
    const date = startOfUtcDay(tournament.date);
    const key = date.toISOString();
    const metric = liveDaily.get(key) ?? { date, tournaments: 0, matches: 0, activePlayers: new Set<string>() };
    metric.tournaments += 1;
    metric.matches += tournament.tournamentRounds.reduce((sum, round) => sum + round.matches.length, 0);
    tournament.tournamentPlayers.forEach((player) => metric.activePlayers.add(player.userId));
    liveDaily.set(key, metric);
  }
  const dailyRows = daily.length > 0
    ? daily.map((metric) => ({ date: metric.date.toISOString(), tournaments: metric.tournaments, matches: metric.matches, activePlayers: metric.activePlayers, pvAwarded: metric.pvAwarded, pvAdjusted: metric.pvAdjusted, pvSpent: metric.pvSpent }))
    : Array.from(liveDaily.values()).map((metric) => ({ date: metric.date.toISOString(), tournaments: metric.tournaments, matches: metric.matches, activePlayers: metric.activePlayers.size, pvAwarded: 0, pvAdjusted: 0, pvSpent: 0 }));
  return {
    updatedAt: new Date().toISOString(),
    season: mapSeason(season),
    kpis: {
      players: rankingTotal,
      tournaments: totalTournaments,
      matches: totalMatches,
      pvAwarded,
      pvAdjusted: adjustments._sum.amount ?? 0,
      pvSpent: purchases._sum.pricePaid ?? 0,
    },
    topPlayers,
    topPvPlayers,
    ranking: {
      rows: ranking,
      page: currentRankingPage,
      pageSize: rankingPageSize,
      total: rankingTotal,
      totalPages: rankingTotalPages,
      sort: rankingSort,
      direction: rankingDirection,
    },
    daily: dailyRows,
    stores: storeRows,
  };
};

export const ensureCompetitiveSeasonForActivity = async (tx: Prisma.TransactionClient) => ensureActiveCompetitiveSeason(tx);
