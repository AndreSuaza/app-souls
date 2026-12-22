"use server";

import { auth } from "@/auth";
import { deleteAsset, uploadAsset } from "@/lib/assets-storage";
import { prisma } from "@/lib/prisma";
import { MEDIA_SECTION_CONFIG } from "@/models/media.models";
import {
  AdminBattlePassPlayersQuerySchema,
  AdminStoreBattlePassDeliveriesQuerySchema,
  BattlePassPhysicalRewardsExportSchema,
  AdminBattlePassProgressAdjustmentSchema,
  FulfillBattlePassDeliveriesSchema,
  BattlePassClaimIdSchema,
  BattlePassIdSchema,
  BattlePassLevelIdSchema,
  CreateBattlePassSchema,
  ReorderBattlePassLevelsSchema,
  UpdateBattlePassSchema,
  UpsertBattlePassLevelSchema,
  type CreateBattlePassInput,
  type UpdateBattlePassInput,
  type UpsertBattlePassLevelInput,
} from "@/schemas/battle-pass/battle-pass.schema";
import { calculateBattlePassProgress, countBattlePassTournaments, isPhysicalRewardPending } from "@/logic/battle-pass-progress";
import type { AvatarType, Prisma } from "@prisma/client";
import sharp from "sharp";
import { z } from "zod";
import { textContains } from "@/utils/text-filter";

const requireAdmin = async () => {
  const session = await auth();
  if (!session?.user?.idd || session.user.role !== "admin") {
    throw new Error("No tienes permisos para administrar el pase de batalla.");
  }

  return session.user.idd;
};

const AdminBattlePassClaimsFiltersSchema = z.object({
  status: z
    .enum(["ALL", "CLAIMED", "PENDING_FULFILLMENT", "FULFILLED"])
    .optional()
    .default("PENDING_FULFILLMENT"),
  page: z.number().int().min(1).optional().default(1),
  perPage: z.number().int().min(1).max(50).optional().default(10),
});

const buildSafeName = (name: string) => {
  const base = name.replace(/\.[^/.]+$/, "");
  const normalized = base
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9-_]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .toLowerCase();
  return normalized || "recompensa";
};

const normalizeDateRange = (startsAt: Date, endsAt: Date) => {
  const normalizedStartsAt = new Date(startsAt);
  normalizedStartsAt.setUTCHours(0, 0, 0, 0);

  const normalizedEndsAt = new Date(endsAt);
  normalizedEndsAt.setUTCHours(23, 59, 59, 999);

  return {
    startsAt: normalizedStartsAt,
    endsAt: normalizedEndsAt,
  };
};

const battlePassSelect = {
  id: true,
  title: true,
  description: true,
  seasonNumber: true,
  startsAt: true,
  endsAt: true,
  status: true,
  backgroundImageUrl: true,
  createdAt: true,
  updatedAt: true,
  _count: {
    select: {
      levels: true,
      claims: true,
    },
  },
} satisfies Prisma.BattlePassSelect;

const levelSelect = {
  id: true,
  battlePassId: true,
  levelNumber: true,
  title: true,
  description: true,
  imageUrl: true,
  rewardType: true,
  rewardAvatarId: true,
  victoryPointsReward: true,
  manualRewardLabel: true,
  createdAt: true,
  updatedAt: true,
  rewardAvatar: {
    select: {
      id: true,
      name: true,
      imageUrl: true,
      type: true,
      rarity: true,
    },
  },
  _count: {
    select: {
      claims: true,
    },
  },
} satisfies Prisma.BattlePassLevelSelect;

const mapBattlePass = (
  pass: Prisma.BattlePassGetPayload<{
    select: typeof battlePassSelect;
  }>,
) => ({
  id: pass.id,
  title: pass.title,
  description: pass.description,
  seasonNumber: pass.seasonNumber,
  startsAt: pass.startsAt.toISOString(),
  endsAt: pass.endsAt.toISOString(),
  status: pass.status,
  backgroundImageUrl: pass.backgroundImageUrl,
  createdAt: pass.createdAt.toISOString(),
  updatedAt: pass.updatedAt.toISOString(),
  levelsCount: pass._count.levels,
  claimsCount: pass._count.claims,
});

const mapLevel = (
  level: Prisma.BattlePassLevelGetPayload<{
    select: typeof levelSelect;
  }>,
) => ({
  id: level.id,
  battlePassId: level.battlePassId,
  levelNumber: level.levelNumber,
  title: level.title,
  description: level.description,
  imageUrl: level.imageUrl,
  rewardType: level.rewardType,
  rewardAvatarId: level.rewardAvatarId,
  victoryPointsReward: level.victoryPointsReward,
  manualRewardLabel: level.manualRewardLabel,
  createdAt: level.createdAt.toISOString(),
  updatedAt: level.updatedAt.toISOString(),
  claimsCount: level._count.claims,
  rewardAvatar: level.rewardAvatar
    ? {
        id: level.rewardAvatar.id,
        name: level.rewardAvatar.name,
        imageUrl: level.rewardAvatar.imageUrl,
        type: level.rewardAvatar.type,
        rarity: level.rewardAvatar.rarity,
      }
    : null,
});

export type AdminBattlePassListItem = ReturnType<typeof mapBattlePass>;
export type AdminBattlePassLevel = ReturnType<typeof mapLevel>;
export type AdminBattlePassRewardMix = {
  AVATAR: number;
  BANNER: number;
  PV: number;
  MANUAL: number;
};

export type AdminBattlePassStats = {
  pendingStoreDeliveriesCount: number;
  rewardMix: AdminBattlePassRewardMix;
  totalPvReward: number;
  playersWithProgress: number;
  globalProgressPercent: number;
  claimRatioPercent: number;
  maxLevelNumber: number;
};

export type AdminBattlePassDetail = AdminBattlePassListItem & {
  levels: AdminBattlePassLevel[];
  stats: AdminBattlePassStats;
};

export type AdminBattlePassPlayerProgress = {
  user: {
    id: string;
    nickname: string;
    name: string | null;
    lastname: string | null;
    email: string | null;
  };
  automaticProgress: number;
  manualOffset: number;
  effectiveProgress: number;
  maxLevel: number;
  claimedLevels: number;
  claimedLockedLevels: number;
  lastAdjustmentAt: string | null;
  pendingDeliveries: PendingBattlePassDelivery[];
};

export type AdminBattlePassPlayersResult = {
  items: AdminBattlePassPlayerProgress[];
  totalCount: number;
  totalPages: number;
  currentPage: number;
  perPage: number;
};

export type BattlePassRewardOption = {
  id: string;
  name: string;
  imageUrl: string;
  type: "AVATAR" | "BANNER";
  rarity: string;
  availability: string | null;
};

export type AdminBattlePassClaim = {
  id: string;
  rewardType: string;
  status: string;
  claimedAt: string;
  fulfilledAt: string | null;
  victoryPointsAwarded: number | null;
  user: {
    id: string;
    nickname: string | null;
    email: string | null;
    name: string | null;
    lastname: string | null;
  };
  battlePass: {
    id: string;
    title: string;
    seasonNumber: number;
  };
  level: {
    id: string;
    levelNumber: number;
    title: string;
    imageUrl: string | null;
    manualRewardLabel: string | null;
  };
  rewardAvatar: {
    id: string;
    name: string;
    imageUrl: string;
    type: string;
  } | null;
};

export type AdminBattlePassClaimsPage = {
  items: AdminBattlePassClaim[];
  totalCount: number;
  totalItems: number;
  totalPages: number;
  currentPage: number;
  perPage: number;
};

export type PendingBattlePassDelivery = Pick<
  AdminBattlePassClaim,
  "user" | "battlePass" | "level" | "rewardAvatar"
> & {
  claimId: string | null;
  claimedAt: string | null;
  progress: number;
  maxLevel: number;
};

export type PendingBattlePassDeliveriesPage = Omit<AdminBattlePassClaimsPage, "items"> & {
  items: PendingBattlePassDelivery[];
};

export type BattlePassPhysicalRewardsExportRow = {
  nickname: string;
  name: string;
  pass: string;
  season: number;
  level: string;
  quantity: number;
  reward: string;
  status: "PENDING" | "FULFILLED" | "MIXED";
  store: string;
  city: string;
  address: string;
};

export type BattlePassPhysicalRewardsExport = {
  pass: {
    id: string;
    title: string;
    seasonNumber: number;
  };
  rows: BattlePassPhysicalRewardsExportRow[];
};

const deliveryPassSelect = {
  id: true,
  title: true,
  seasonNumber: true,
  status: true,
  startsAt: true,
  endsAt: true,
  levels: {
    orderBy: { levelNumber: "asc" },
    select: {
      id: true,
      levelNumber: true,
      title: true,
      imageUrl: true,
      manualRewardLabel: true,
      rewardType: true,
    },
  },
} satisfies Prisma.BattlePassSelect;

type DeliveryPass = Prisma.BattlePassGetPayload<{ select: typeof deliveryPassSelect }>;

// Una lectura nunca crea reclamos: los pendientes se derivan del progreso actual.
const getPassProgressData = async (
  db: Prisma.TransactionClient,
  pass: Pick<DeliveryPass, "id" | "startsAt" | "endsAt" | "levels">,
  userIds?: string[],
) => {
  const userFilter = userIds ? { userId: { in: userIds } } : {};
  const [tournaments, overrides, claims] = await Promise.all([
    db.tournament.findMany({
      where: {
        status: "finished",
        date: { gte: pass.startsAt, lte: pass.endsAt },
        ...(userIds ? { tournamentPlayers: { some: userFilter } } : {}),
      },
      select: {
        storeId: true, date: true,
        tournamentPlayers: { where: userFilter, select: { userId: true } },
      },
    }),
    db.battlePassUserProgress.findMany({
      where: { battlePassId: pass.id, ...userFilter },
      select: { userId: true, manualOffset: true },
    }),
    db.battlePassClaim.findMany({
      where: { battlePassId: pass.id, ...userFilter },
      select: {
        id: true, userId: true, battlePassLevelId: true,
        status: true, claimedAt: true,
      },
    }),
  ]);
  const automaticByUser = countBattlePassTournaments(tournaments);
  const offsetByUser = new Map(overrides.map((item) => [item.userId, item.manualOffset]));
  const claimsByUser = new Map<string, Map<string, (typeof claims)[number]>>();
  for (const claim of claims) {
    const userClaims = claimsByUser.get(claim.userId) ?? new Map();
    userClaims.set(claim.battlePassLevelId, claim);
    claimsByUser.set(claim.userId, userClaims);
  }
  const maxLevel = Math.max(0, ...pass.levels.map((level) => level.levelNumber));
  const candidateIds = new Set([
    ...automaticByUser.keys(), ...offsetByUser.keys(), ...claimsByUser.keys(),
  ]);
  const progressByUser = new Map(Array.from(candidateIds, (userId) => [
    userId,
    calculateBattlePassProgress({
      automaticProgress: automaticByUser.get(userId) ?? 0,
      manualOffset: offsetByUser.get(userId) ?? 0,
      maxLevel,
    }),
  ]));
  return { automaticByUser, offsetByUser, claimsByUser, progressByUser, maxLevel };
};

type PassProgressData = Awaited<ReturnType<typeof getPassProgressData>>;

const getPendingLevels = (pass: DeliveryPass, data: PassProgressData, userId: string) => {
  if (pass.status !== "ACTIVE" && pass.status !== "ARCHIVED") return [];
  return pass.levels.filter((level) => isPhysicalRewardPending({
    ...level,
    progress: data.progressByUser.get(userId) ?? 0,
    claimStatus: data.claimsByUser.get(userId)?.get(level.id)?.status,
  }));
};

const mapPendingDeliveries = (
  pass: DeliveryPass,
  data: PassProgressData,
  user: PendingBattlePassDelivery["user"],
): PendingBattlePassDelivery[] => getPendingLevels(pass, data, user.id).map((level) => {
  const claim = data.claimsByUser.get(user.id)?.get(level.id);
  return {
    user,
    battlePass: { id: pass.id, title: pass.title, seasonNumber: pass.seasonNumber },
    level: {
      id: level.id, levelNumber: level.levelNumber, title: level.title,
      imageUrl: level.imageUrl, manualRewardLabel: level.manualRewardLabel,
    },
    rewardAvatar: null,
    claimId: claim?.id ?? null,
    claimedAt: claim?.claimedAt.toISOString() ?? null,
    progress: data.progressByUser.get(user.id) ?? 0,
    maxLevel: data.maxLevel,
  };
});

const adminBattlePassClaimSelect = {
  id: true,
  rewardType: true,
  status: true,
  claimedAt: true,
  fulfilledAt: true,
  victoryPointsAwarded: true,
  user: {
    select: {
      id: true,
      nickname: true,
      email: true,
      name: true,
      lastname: true,
    },
  },
  battlePass: {
    select: {
      id: true,
      title: true,
      seasonNumber: true,
    },
  },
  battlePassLevel: {
    select: {
      id: true,
      levelNumber: true,
      title: true,
      imageUrl: true,
      manualRewardLabel: true,
    },
  },
  rewardAvatar: {
    select: {
      id: true,
      name: true,
      imageUrl: true,
      type: true,
    },
  },
} satisfies Prisma.BattlePassClaimSelect;

type AdminBattlePassClaimRecord = Prisma.BattlePassClaimGetPayload<{
  select: typeof adminBattlePassClaimSelect;
}>;

const mapAdminBattlePassClaim = (
  claim: AdminBattlePassClaimRecord,
): AdminBattlePassClaim => ({
  id: claim.id,
  rewardType: claim.rewardType,
  status: claim.status,
  claimedAt: claim.claimedAt.toISOString(),
  fulfilledAt: claim.fulfilledAt?.toISOString() ?? null,
  victoryPointsAwarded: claim.victoryPointsAwarded,
  user: claim.user,
  battlePass: claim.battlePass,
  level: {
    id: claim.battlePassLevel.id,
    levelNumber: claim.battlePassLevel.levelNumber,
    title: claim.battlePassLevel.title,
    imageUrl: claim.battlePassLevel.imageUrl,
    manualRewardLabel: claim.battlePassLevel.manualRewardLabel,
  },
  rewardAvatar: claim.rewardAvatar,
});

const normalizeLevelData = async (
  input: UpsertBattlePassLevelInput,
): Promise<Prisma.BattlePassLevelUncheckedCreateInput> => {
  let rewardAvatarId = input.rewardAvatarId ?? null;
  let imageUrl = input.imageUrl ?? null;
  let victoryPointsReward: number | null = null;
  let manualRewardLabel: string | null = null;

  if (input.rewardType === "AVATAR" || input.rewardType === "BANNER") {
    const expectedType: AvatarType = input.rewardType;
    const avatar = await prisma.avatar.findFirst({
      where: {
        id: rewardAvatarId ?? "",
        type: expectedType,
      },
      select: {
        id: true,
        imageUrl: true,
      },
    });

    if (!avatar) {
      throw new Error("El cosmetico seleccionado no existe o no coincide.");
    }

    rewardAvatarId = avatar.id;
    imageUrl = imageUrl || avatar.imageUrl;
  } else if (input.rewardType === "PV") {
    rewardAvatarId = null;
    victoryPointsReward = input.victoryPointsReward ?? 0;
  } else {
    rewardAvatarId = null;
    manualRewardLabel = input.manualRewardLabel ?? null;
  }

  return {
    battlePassId: input.battlePassId,
    levelNumber: input.levelNumber,
    title: input.title,
    description: input.description ?? null,
    imageUrl,
    rewardType: input.rewardType,
    rewardAvatarId,
    victoryPointsReward,
    manualRewardLabel,
  };
};

const persistBattlePassLevel = async (input: UpsertBattlePassLevelInput) => {
  const data = await normalizeLevelData(input);

  const pass = await prisma.battlePass.findUnique({
    where: { id: input.battlePassId },
    select: { id: true },
  });

  if (!pass) {
    throw new Error("El pase de batalla no existe.");
  }

  if (input.id) {
    const updated = await prisma.battlePassLevel.update({
      where: { id: input.id },
      data,
      select: levelSelect,
    });
    return mapLevel(updated);
  }

  const created = await prisma.battlePassLevel.create({
    data,
    select: levelSelect,
  });

  return mapLevel(created);
};

const parseLevelFormData = (formData: FormData) =>
  UpsertBattlePassLevelSchema.parse({
    id: String(formData.get("id") ?? "") || undefined,
    battlePassId: formData.get("battlePassId"),
    levelNumber: Number(formData.get("levelNumber")),
    title: formData.get("title"),
    description: formData.get("description"),
    imageUrl: formData.get("imageUrl"),
    rewardType: formData.get("rewardType"),
    rewardAvatarId: String(formData.get("rewardAvatarId") ?? "") || null,
    victoryPointsReward: Number(formData.get("victoryPointsReward") ?? 0),
    manualRewardLabel: formData.get("manualRewardLabel"),
  });

const uploadBattlePassRewardImage = async (file: File, title: string) => {
  const config = MEDIA_SECTION_CONFIG["battle-pass-rewards"];

  if (!file.type.startsWith("image/")) {
    throw new Error("Solo se permiten imagenes.");
  }

  const maxBytes = config.maxSizeMb * 1024 * 1024;
  if (file.size > maxBytes) {
    throw new Error(`La imagen supera el limite de ${config.maxSizeMb}MB.`);
  }

  const inputBuffer = Buffer.from(await file.arrayBuffer());
  const outputBuffer = await sharp(inputBuffer).webp({ quality: 90 }).toBuffer();
  const safeName = buildSafeName(title || file.name);
  const path = `${config.folder}/${safeName}-${crypto.randomUUID()}.webp`;

  return uploadAsset({
    path,
    buffer: outputBuffer,
    contentType: "image/webp",
  });
};

const uploadBattlePassBackgroundImage = async (file: File, title: string) => {
  const config = MEDIA_SECTION_CONFIG["battle-pass-backgrounds"];

  if (!file.type.startsWith("image/")) {
    throw new Error("Solo se permiten imagenes.");
  }

  const maxBytes = config.maxSizeMb * 1024 * 1024;
  if (file.size > maxBytes) {
    throw new Error(`La imagen supera el limite de ${config.maxSizeMb}MB.`);
  }

  const inputBuffer = Buffer.from(await file.arrayBuffer());
  const outputBuffer = await sharp(inputBuffer).webp({ quality: 88 }).toBuffer();
  const safeName = buildSafeName(title || file.name);
  const path = `${config.folder}/${safeName}-${crypto.randomUUID()}.webp`;

  return uploadAsset({
    path,
    buffer: outputBuffer,
    contentType: "image/webp",
  });
};

const parseBattlePassFormData = (formData: FormData) => {
  const id = String(formData.get("id") ?? "");

  return (id ? UpdateBattlePassSchema : CreateBattlePassSchema).parse({
    ...(id ? { id } : {}),
    title: formData.get("title"),
    description: formData.get("description"),
    seasonNumber: Number(formData.get("seasonNumber")),
    startsAt: formData.get("startsAt"),
    endsAt: formData.get("endsAt"),
    status: formData.get("status"),
    backgroundImageUrl: formData.get("backgroundImageUrl"),
  });
};

const persistBattlePass = async (
  data: CreateBattlePassInput | UpdateBattlePassInput,
) => {
  const isUpdate = "id" in data;
  const { startsAt, endsAt } = normalizeDateRange(data.startsAt, data.endsAt);
  const result = await prisma.$transaction(async (tx) => {
    if (data.status === "ACTIVE") {
      await tx.battlePass.updateMany({
        where: {
          status: "ACTIVE",
          ...(isUpdate ? { id: { not: data.id } } : {}),
        },
        data: { status: "ARCHIVED" },
      });
    }

    if (isUpdate) {
      return tx.battlePass.update({
        where: { id: data.id },
        data: {
          title: data.title,
          description: data.description,
          seasonNumber: data.seasonNumber,
          startsAt,
          endsAt,
          status: data.status,
          backgroundImageUrl: data.backgroundImageUrl,
        },
        select: battlePassSelect,
      });
    }

    return tx.battlePass.create({
      data: {
        title: data.title,
        description: data.description,
        seasonNumber: data.seasonNumber,
        startsAt,
        endsAt,
        status: data.status,
        backgroundImageUrl: data.backgroundImageUrl,
      },
      select: battlePassSelect,
    });
  });

  return mapBattlePass(result);
};

export const getAdminBattlePassesAction = async (): Promise<
  AdminBattlePassListItem[]
> => {
  await requireAdmin();

  const passes = await prisma.battlePass.findMany({
    select: battlePassSelect,
    orderBy: [{ seasonNumber: "desc" }, { createdAt: "desc" }],
  });

  return passes.map(mapBattlePass);
};

export const getAdminBattlePassDetailAction = async (
  input: unknown,
): Promise<AdminBattlePassDetail> => {
  await requireAdmin();
  const parsed = BattlePassIdSchema.parse(input);

  const pass = await prisma.battlePass.findUnique({
    where: { id: parsed.battlePassId },
    select: {
      ...battlePassSelect,
      levels: {
        select: levelSelect,
        orderBy: { levelNumber: "asc" },
      },
    },
  });

  if (!pass) {
    throw new Error("El pase de batalla no existe.");
  }

  const progressData = await getPassProgressData(prisma, pass);
  const pendingStoreDeliveriesCount = Array.from(progressData.progressByUser.keys())
    .reduce((total, userId) => total + getPendingLevels(pass, progressData, userId).length, 0);

  const rewardMix = pass.levels.reduce<AdminBattlePassRewardMix>(
    (summary, level) => {
      summary[level.rewardType] += 1;
      return summary;
    },
    {
      AVATAR: 0,
      BANNER: 0,
      PV: 0,
      MANUAL: 0,
    },
  );
  const totalPvReward = pass.levels.reduce(
    (total, level) => total + (level.victoryPointsReward ?? 0),
    0,
  );
  const maxLevelNumber = pass.levels.reduce(
    (highest, level) => Math.max(highest, level.levelNumber),
    0,
  );
  const effectiveProgressByUser = new Map(
    Array.from(progressData.progressByUser).filter(([, progress]) => progress > 0),
  );

  const playersWithProgress = effectiveProgressByUser.size;
  const totalProgressPercent =
    playersWithProgress > 0 && maxLevelNumber > 0
      ? Array.from(effectiveProgressByUser.values()).reduce(
          (total, progress) =>
            total + (Math.min(progress, maxLevelNumber) / maxLevelNumber) * 100,
          0,
        )
      : 0;
  const globalProgressPercent =
    playersWithProgress > 0
      ? Math.round(totalProgressPercent / playersWithProgress)
      : 0;
  const possibleClaims = playersWithProgress * pass.levels.length;
  const claimRatioPercent =
    possibleClaims > 0
      ? Math.min(Math.round((pass._count.claims / possibleClaims) * 100), 100)
      : 0;

  return {
    ...mapBattlePass(pass),
    levels: pass.levels.map(mapLevel),
    stats: {
      pendingStoreDeliveriesCount,
      rewardMix,
      totalPvReward,
      playersWithProgress,
      globalProgressPercent,
      claimRatioPercent,
      maxLevelNumber,
    },
  };
};

const buildPlayerSearchFilter = (query: string): Prisma.UserWhereInput | null => {
  const normalizedQuery = query.trim();

  if (!normalizedQuery) return null;

  return {
    OR: [
      { nickname: textContains(normalizedQuery) },
      { email: textContains(normalizedQuery) },
      { name: textContains(normalizedQuery) },
      { lastname: textContains(normalizedQuery) },
    ],
  };
};

export const getAdminBattlePassPlayersAction = async (
  input: unknown,
): Promise<AdminBattlePassPlayersResult> => {
  await requireAdmin();
  const parsed = AdminBattlePassPlayersQuerySchema.parse(input);
  const pass = await prisma.battlePass.findUnique({
    where: { id: parsed.battlePassId }, select: deliveryPassSelect,
  });
  if (!pass) throw new Error("El pase de batalla no existe.");
  const where = buildPlayerSearchFilter(parsed.query) ?? {};
  // El progreso del pase se calcula completo para saber a quién se le deben
  // recompensas físicas: esos jugadores encabezan el listado.
  const data = await getPassProgressData(prisma, pass);
  const pendingCountByUser = new Map<string, number>();
  for (const userId of data.progressByUser.keys()) {
    const count = getPendingLevels(pass, data, userId).length;
    if (count) pendingCountByUser.set(userId, count);
  }
  const pendingIds = Array.from(pendingCountByUser.keys());
  const [totalCount, pendingMatches] = await Promise.all([
    prisma.user.count({ where }),
    pendingIds.length
      ? prisma.user.findMany({
          where: { AND: [where, { id: { in: pendingIds } }] },
          select: { id: true, nickname: true },
        })
      : Promise.resolve([]),
  ]);
  // Más recompensas pendientes primero; a igualdad, por nickname.
  const pendingOrder = pendingMatches
    .sort((left, right) =>
      (pendingCountByUser.get(right.id) ?? 0) - (pendingCountByUser.get(left.id) ?? 0) ||
      (left.nickname ?? "").localeCompare(right.nickname ?? "") ||
      left.id.localeCompare(right.id))
    .map((user) => user.id);
  const totalPages = Math.max(1, Math.ceil(totalCount / parsed.perPage));
  const currentPage = Math.min(parsed.page, totalPages);
  const skip = (currentPage - 1) * parsed.perPage;
  const userSelect = { id: true, nickname: true, name: true, lastname: true, email: true } as const;
  const pagePendingIds = pendingOrder.slice(skip, skip + parsed.perPage);
  const restTake = parsed.perPage - pagePendingIds.length;
  const [pendingUsers, restUsers] = await Promise.all([
    pagePendingIds.length
      ? prisma.user.findMany({ where: { id: { in: pagePendingIds } }, select: userSelect })
      : Promise.resolve([]),
    restTake > 0
      ? prisma.user.findMany({
          where: { AND: [where, { id: { notIn: pendingOrder } }] },
          orderBy: [{ nickname: "asc" }, { id: "asc" }],
          skip: Math.max(0, skip - pendingOrder.length), take: restTake,
          select: userSelect,
        })
      : Promise.resolve([]),
  ]);
  const pendingUserById = new Map(pendingUsers.map((user) => [user.id, user]));
  const users = [
    ...pagePendingIds.flatMap((id) => pendingUserById.get(id) ?? []),
    ...restUsers,
  ];
  const pagination = { totalCount, totalPages, currentPage, perPage: parsed.perPage };
  if (!users.length) return { items: [], ...pagination };
  const adjustments = await prisma.battlePassProgressAdjustment.findMany({
    where: { battlePassId: pass.id, userId: { in: users.map((user) => user.id) } },
    orderBy: { createdAt: "desc" }, distinct: ["userId"],
    select: { userId: true, createdAt: true },
  });
  const lastAdjustmentByUser = new Map(adjustments.map((item) => [item.userId, item.createdAt]));
  return {
    ...pagination,
    items: users.map((user) => {
      const effectiveProgress = data.progressByUser.get(user.id) ?? 0;
      const claims = data.claimsByUser.get(user.id);
      return {
        user,
        automaticProgress: data.automaticByUser.get(user.id) ?? 0,
        manualOffset: data.offsetByUser.get(user.id) ?? 0,
        effectiveProgress, maxLevel: data.maxLevel,
        claimedLevels: claims?.size ?? 0,
        claimedLockedLevels: pass.levels.filter((level) =>
          level.levelNumber > effectiveProgress && claims?.has(level.id),
        ).length,
        lastAdjustmentAt: lastAdjustmentByUser.get(user.id)?.toISOString() ?? null,
        pendingDeliveries: mapPendingDeliveries(pass, data, user),
      };
    }),
  };
};

export const adjustAdminBattlePassPlayerProgressAction = async (
  input: unknown,
) => {
  const adminId = await requireAdmin();
  const parsed = AdminBattlePassProgressAdjustmentSchema.parse(input);

  const result = await prisma.$transaction(async (tx) => {
    const [pass, user, currentProgress] = await Promise.all([
      tx.battlePass.findUnique({
        where: { id: parsed.battlePassId },
        select: { id: true },
      }),
      tx.user.findFirst({
        where: { id: parsed.userId },
        select: { id: true },
      }),
      tx.battlePassUserProgress.findUnique({
        where: {
          userId_battlePassId: {
            userId: parsed.userId,
            battlePassId: parsed.battlePassId,
          },
        },
        select: { manualOffset: true },
      }),
    ]);

    if (!pass) throw new Error("El pase de batalla no existe.");
    if (!user) throw new Error("El jugador seleccionado no existe.");

    const previousOffset = currentProgress?.manualOffset ?? 0;
    const nextOffset = previousOffset + parsed.amount;
    const progress = await tx.battlePassUserProgress.upsert({
      where: {
        userId_battlePassId: {
          userId: parsed.userId,
          battlePassId: parsed.battlePassId,
        },
      },
      create: {
        userId: parsed.userId,
        battlePassId: parsed.battlePassId,
        manualOffset: nextOffset,
      },
      update: { manualOffset: nextOffset },
      select: { manualOffset: true },
    });

    const adjustment = await tx.battlePassProgressAdjustment.create({
      data: {
        userId: parsed.userId,
        battlePassId: parsed.battlePassId,
        adminId,
        amount: parsed.amount,
        previousOffset,
        nextOffset,
        reason: parsed.reason,
      },
      select: { id: true, amount: true, nextOffset: true, createdAt: true },
    });

    return { progress, adjustment };
  });

  return {
    ok: true,
    manualOffset: result.progress.manualOffset,
    adjustment: {
      id: result.adjustment.id,
      amount: result.adjustment.amount,
      nextOffset: result.adjustment.nextOffset,
      createdAt: result.adjustment.createdAt.toISOString(),
    },
  };
};

export const createBattlePassAction = async (input: unknown) => {
  await requireAdmin();
  const parsed = CreateBattlePassSchema.parse(input);
  return persistBattlePass(parsed);
};

export const updateBattlePassAction = async (input: unknown) => {
  await requireAdmin();
  const parsed = UpdateBattlePassSchema.parse(input);
  return persistBattlePass(parsed);
};

export const upsertBattlePassWithBackgroundAction = async (
  formData: FormData,
) => {
  await requireAdmin();

  const file = formData.get("backgroundImageFile");
  const hasImageFile = file instanceof File && file.size > 0;
  let uploadedPathname: string | null = null;
  const parsed = parseBattlePassFormData(formData);

  try {
    const backgroundImageUrl = hasImageFile
      ? (await uploadBattlePassBackgroundImage(file, parsed.title)).pathname
      : parsed.backgroundImageUrl;

    if (backgroundImageUrl && hasImageFile) {
      uploadedPathname = backgroundImageUrl;
    }

    return persistBattlePass({
      ...parsed,
      backgroundImageUrl,
    });
  } catch (error) {
    if (uploadedPathname) {
      await deleteAsset(uploadedPathname).catch((deleteError) => {
        console.error(
          "[upsertBattlePassWithBackgroundAction:cleanup]",
          deleteError,
        );
      });
    }

    throw error;
  }
};

export const deleteBattlePassAction = async (input: unknown) => {
  await requireAdmin();
  const parsed = BattlePassIdSchema.parse(input);

  const claimsCount = await prisma.battlePassClaim.count({
    where: { battlePassId: parsed.battlePassId },
  });

  if (claimsCount > 0) {
    throw new Error("No puedes eliminar un pase con recompensas reclamadas.");
  }

  await prisma.$transaction([
    prisma.battlePassLevel.deleteMany({
      where: { battlePassId: parsed.battlePassId },
    }),
    prisma.battlePass.delete({ where: { id: parsed.battlePassId } }),
  ]);

  return { ok: true };
};

export const upsertBattlePassLevelAction = async (input: unknown) => {
  await requireAdmin();
  const parsed = UpsertBattlePassLevelSchema.parse(input);
  return persistBattlePassLevel(parsed);
};

export const upsertBattlePassLevelWithImageAction = async (
  formData: FormData,
) => {
  await requireAdmin();

  const file = formData.get("imageFile");
  const hasImageFile = file instanceof File && file.size > 0;
  let uploadedPathname: string | null = null;

  const parsed = parseLevelFormData(formData);

  try {
    const imageUrl =
      parsed.rewardType === "MANUAL" && hasImageFile
        ? (await uploadBattlePassRewardImage(file, parsed.title)).pathname
        : parsed.imageUrl;

    if (imageUrl && parsed.rewardType === "MANUAL" && hasImageFile) {
      uploadedPathname = imageUrl;
    }

    return persistBattlePassLevel({
      ...parsed,
      imageUrl,
    });
  } catch (error) {
    if (uploadedPathname) {
      await deleteAsset(uploadedPathname).catch((deleteError) => {
        console.error("[upsertBattlePassLevelWithImageAction:cleanup]", deleteError);
      });
    }

    throw error;
  }
};

export const deleteBattlePassLevelAction = async (input: unknown) => {
  await requireAdmin();
  const parsed = BattlePassLevelIdSchema.parse(input);

  const claimsCount = await prisma.battlePassClaim.count({
    where: { battlePassLevelId: parsed.levelId },
  });

  if (claimsCount > 0) {
    throw new Error("No puedes eliminar un nivel con reclamos registrados.");
  }

  await prisma.battlePassLevel.delete({
    where: { id: parsed.levelId },
  });

  return { ok: true };
};

export const reorderBattlePassLevelsAction = async (input: unknown) => {
  await requireAdmin();
  const parsed = ReorderBattlePassLevelsSchema.parse(input);
  const uniqueLevelIds = new Set(parsed.levelIds);

  if (uniqueLevelIds.size !== parsed.levelIds.length) {
    throw new Error("El orden enviado contiene niveles repetidos.");
  }

  const pass = await prisma.battlePass.findUnique({
    where: { id: parsed.battlePassId },
    select: {
      id: true,
      status: true,
      levels: {
        select: { id: true },
      },
      _count: {
        select: {
          claims: true,
        },
      },
    },
  });

  if (!pass) {
    throw new Error("El pase de batalla no existe.");
  }

  if (pass.status !== "DRAFT") {
    throw new Error("Solo puedes reordenar niveles de pases en borrador.");
  }

  if (pass._count.claims > 0) {
    throw new Error("No puedes reordenar un pase con reclamos registrados.");
  }

  if (pass.levels.length !== parsed.levelIds.length) {
    throw new Error("El orden debe incluir todos los niveles del pase.");
  }

  const passLevelIds = new Set(pass.levels.map((level) => level.id));
  const everyLevelBelongsToPass = parsed.levelIds.every((levelId) =>
    passLevelIds.has(levelId),
  );

  if (!everyLevelBelongsToPass) {
    throw new Error("El orden contiene niveles que no pertenecen al pase.");
  }

  await prisma.$transaction([
    ...parsed.levelIds.map((levelId, index) =>
      prisma.battlePassLevel.update({
        where: { id: levelId },
        data: { levelNumber: -(index + 1) },
      }),
    ),
    ...parsed.levelIds.map((levelId, index) =>
      prisma.battlePassLevel.update({
        where: { id: levelId },
        data: { levelNumber: index + 1 },
      }),
    ),
  ]);

  return { ok: true };
};

export const getBattlePassRewardOptionsAction = async (): Promise<
  BattlePassRewardOption[]
> => {
  await requireAdmin();

  const items = await prisma.avatar.findMany({
    where: {
      type: { in: ["AVATAR", "BANNER"] },
    },
    select: {
      id: true,
      name: true,
      imageUrl: true,
      type: true,
      rarity: true,
      availability: true,
    },
    orderBy: [{ type: "asc" }, { name: "asc" }],
  });

  return items.map((item) => ({
    id: item.id,
    name: item.name,
    imageUrl: item.imageUrl,
    type: item.type as "AVATAR" | "BANNER",
    rarity: item.rarity,
    availability: item.availability,
  }));
};

export const getAdminBattlePassClaimsAction = async (
  input?: unknown,
): Promise<AdminBattlePassClaimsPage> => {
  await requireAdmin();
  const { status, page, perPage } = AdminBattlePassClaimsFiltersSchema.parse(
    input ?? {},
  );
  const where = status === "ALL" ? {} : { status };
  const totalItems = await prisma.battlePassClaim.count({ where });
  const totalPages = Math.max(1, Math.ceil(totalItems / perPage));
  const currentPage = Math.min(page, totalPages);

  const claims = await prisma.battlePassClaim.findMany({
    where,
    orderBy: [{ claimedAt: "desc" }, { id: "desc" }],
    skip: (currentPage - 1) * perPage,
    take: perPage,
    select: adminBattlePassClaimSelect,
  });

  return {
    items: claims.map(mapAdminBattlePassClaim),
    totalCount: totalItems,
    totalItems,
    totalPages,
    currentPage,
    perPage,
  };
};

export const getStoreBattlePassDeliveriesAction = async (
  input?: unknown,
): Promise<PendingBattlePassDeliveriesPage> => {
  await requireAdmin();
  const parsed = AdminStoreBattlePassDeliveriesQuerySchema.parse(input ?? {});
  const passes = await prisma.battlePass.findMany({
    where: { status: { in: ["ACTIVE", "ARCHIVED"] }, levels: { some: { rewardType: "MANUAL" } } },
    select: deliveryPassSelect, orderBy: { seasonNumber: "desc" },
  });
  const contexts = await Promise.all(passes.map(async (pass) => ({
    pass, data: await getPassProgressData(prisma, pass),
  })));
  const pendingCountByUser = new Map<string, number>();
  for (const { pass, data } of contexts) {
    for (const userId of data.progressByUser.keys()) {
      const count = getPendingLevels(pass, data, userId).length;
      if (count) pendingCountByUser.set(userId, (pendingCountByUser.get(userId) ?? 0) + count);
    }
  }
  const where: Prisma.UserWhereInput = {
    id: { in: Array.from(pendingCountByUser.keys()) },
    ...(buildPlayerSearchFilter(parsed.query) ?? {}),
  };
  // Solo se transfieren detalles de los jugadores de la página solicitada.
  const matchingUsers = await prisma.user.findMany({ where, select: { id: true } });
  const totalCount = matchingUsers.length;
  const totalItems = matchingUsers.reduce((total, user) => total + (pendingCountByUser.get(user.id) ?? 0), 0);
  const totalPages = Math.max(1, Math.ceil(totalCount / parsed.perPage));
  const currentPage = Math.min(parsed.page, totalPages);
  const users = totalCount ? await prisma.user.findMany({
    where, orderBy: [{ nickname: "asc" }, { id: "asc" }],
    skip: (currentPage - 1) * parsed.perPage, take: parsed.perPage,
    select: { id: true, nickname: true, email: true, name: true, lastname: true },
  }) : [];
  return {
    items: users.flatMap((user) => contexts.flatMap(({ pass, data }) => mapPendingDeliveries(pass, data, user))),
    totalCount, totalItems, totalPages, currentPage, perPage: parsed.perPage,
  };
};

export const exportBattlePassPhysicalRewardsAction = async (
  input: unknown,
): Promise<BattlePassPhysicalRewardsExport> => {
  await requireAdmin();
  const parsed = BattlePassPhysicalRewardsExportSchema.parse(input);
  const pass = await prisma.battlePass.findUnique({
    where: { id: parsed.battlePassId },
    select: deliveryPassSelect,
  });

  if (!pass) throw new Error("El pase de batalla no existe.");

  const data = await getPassProgressData(prisma, pass);
  const physicalLevels = pass.levels.filter((level) => level.rewardType === "MANUAL");
  const candidateIds = new Set<string>();

  for (const userId of data.progressByUser.keys()) {
    const pending = getPendingLevels(pass, data, userId).length > 0;
    const fulfilled = physicalLevels.some(
      (level) => data.claimsByUser.get(userId)?.get(level.id)?.status === "FULFILLED",
    );

    if (pending || (parsed.includeFulfilled && fulfilled)) candidateIds.add(userId);
  }

  if (candidateIds.size === 0) {
    return {
      pass: { id: pass.id, title: pass.title, seasonNumber: pass.seasonNumber },
      rows: [],
    };
  }

  const userIds = Array.from(candidateIds);
  const [users, tournaments] = await Promise.all([
    prisma.user.findMany({
      where: { id: { in: userIds } },
      select: { id: true, nickname: true, name: true, lastname: true },
    }),
    prisma.tournament.findMany({
      where: {
        status: "finished",
        date: { gte: pass.startsAt, lte: pass.endsAt },
        tournamentPlayers: { some: { userId: { in: userIds } } },
      },
      select: {
        date: true,
        storeId: true,
        store: { select: { name: true, city: true, address: true } },
        tournamentPlayers: {
          where: { userId: { in: userIds } },
          select: { userId: true },
        },
      },
    }),
  ]);

  const storesByUser = new Map<
    string,
    Map<string, { id: string; name: string; city: string; address: string; count: number; latestDate: number }>
  >();

  for (const tournament of tournaments) {
    const tournamentUserIds = new Set(
      tournament.tournamentPlayers.map((player) => player.userId),
    );

    for (const userId of tournamentUserIds) {
      const stores = storesByUser.get(userId) ?? new Map();
      const existing = stores.get(tournament.storeId);
      stores.set(tournament.storeId, {
        id: tournament.storeId,
        name: tournament.store.name,
        city: tournament.store.city,
        address: tournament.store.address,
        count: (existing?.count ?? 0) + 1,
        latestDate: Math.max(existing?.latestDate ?? 0, tournament.date.getTime()),
      });
      storesByUser.set(userId, stores);
    }
  }

  const selectFrequentStore = (userId: string) => {
    const stores = storesByUser.get(userId);
    if (!stores) return null;

    return Array.from(stores.values()).sort(
      (a, b) =>
        b.count - a.count ||
        b.latestDate - a.latestDate ||
        a.name.localeCompare(b.name, "es") ||
        a.id.localeCompare(b.id),
    )[0] ?? null;
  };

  const usersById = new Map(users.map((user) => [user.id, user]));
  const groupedRows = new Map<
    string,
    BattlePassPhysicalRewardsExportRow & { userId: string; levels: number[] }
  >();

  for (const userId of userIds) {
    const user = usersById.get(userId);
    if (!user) continue;

    const progress = data.progressByUser.get(userId) ?? 0;
    const claims = data.claimsByUser.get(userId);
    const frequentStore = selectFrequentStore(userId);

    for (const level of physicalLevels) {
      const claim = claims?.get(level.id);
      const isFulfilled = claim?.status === "FULFILLED";
      const isPending = isPhysicalRewardPending({
        ...level,
        progress,
        claimStatus: claim?.status,
      });

      if (!isPending && !(parsed.includeFulfilled && isFulfilled)) continue;

      const reward = level.manualRewardLabel || level.title;
      const status = isFulfilled ? "FULFILLED" : "PENDING";
      const key = `${userId}:${reward}`;
      const existing = groupedRows.get(key);

      if (existing) {
        existing.quantity += 1;
        existing.levels.push(level.levelNumber);
        existing.level = existing.levels.join(", ");
        if (existing.status !== status) existing.status = "MIXED";
        continue;
      }

      groupedRows.set(key, {
        userId,
        nickname: user.nickname,
        name: [user.name, user.lastname].filter(Boolean).join(" "),
        pass: pass.title,
        season: pass.seasonNumber,
        level: String(level.levelNumber),
        quantity: 1,
        reward,
        status,
        store: frequentStore?.name ?? "",
        city: frequentStore?.city ?? "",
        address: frequentStore?.address ?? "",
        levels: [level.levelNumber],
      });
    }
  }

  const rows: BattlePassPhysicalRewardsExportRow[] = Array.from(groupedRows.values()).map(
    (row) => ({
      nickname: row.nickname,
      name: row.name,
      pass: row.pass,
      season: row.season,
      level: row.level,
      quantity: row.quantity,
      reward: row.reward,
      status: row.status,
      store: row.store,
      city: row.city,
      address: row.address,
    }),
  );
  rows.sort(
    (a, b) =>
      a.nickname.localeCompare(b.nickname, "es") ||
      a.reward.localeCompare(b.reward, "es"),
  );

  return {
    pass: { id: pass.id, title: pass.title, seasonNumber: pass.seasonNumber },
    rows,
  };
};

export const getStoreBattlePassDeliveryHistoryAction = async (
  input?: unknown,
): Promise<AdminBattlePassClaimsPage> => {
  await requireAdmin();
  const parsed = AdminStoreBattlePassDeliveriesQuerySchema.parse(input ?? {});
  const searchFilter = buildPlayerSearchFilter(parsed.query);
  const where: Prisma.BattlePassClaimWhereInput = {
    rewardType: "MANUAL",
    status: "FULFILLED",
    ...(searchFilter ? { user: searchFilter } : {}),
  };
  const totalCount = await prisma.battlePassClaim.count({ where });
  const totalPages = Math.max(1, Math.ceil(totalCount / parsed.perPage));
  const currentPage = Math.min(parsed.page, totalPages);
  const claims = await prisma.battlePassClaim.findMany({
    where,
    orderBy: [{ fulfilledAt: "desc" }, { id: "desc" }],
    skip: (currentPage - 1) * parsed.perPage,
    take: parsed.perPage,
    select: adminBattlePassClaimSelect,
  });

  return {
    items: claims.map(mapAdminBattlePassClaim),
    totalCount,
    totalItems: totalCount,
    totalPages,
    currentPage,
    perPage: parsed.perPage,
  };
};

const fulfillPhysicalDeliveries = async (input: unknown) => {
  const parsed = FulfillBattlePassDeliveriesSchema.parse(input);
  const levelIds = Array.from(new Set(parsed.levelIds));

  // La restricción única usuario/nivel y la transacción impiden entregas duplicadas.
  for (let attempt = 0; ; attempt += 1) {
    try {
      return await prisma.$transaction(async (tx) => {
        const user = await tx.user.findUnique({ where: { id: parsed.userId }, select: { id: true } });
        if (!user) throw new Error("El jugador no existe.");
        const passes = await tx.battlePass.findMany({
          where: { levels: { some: { id: { in: levelIds } } } }, select: deliveryPassSelect,
        });
        const selectedLevels = passes.flatMap((pass) => pass.levels.filter((level) => levelIds.includes(level.id)));
        if (selectedLevels.length !== levelIds.length || selectedLevels.some((level) => level.rewardType !== "MANUAL")) {
          throw new Error("Solo puedes entregar recompensas físicas existentes.");
        }
        const now = new Date();
        const items: AdminBattlePassClaim[] = [];
        const newlyClaimedLevelIds: string[] = [];
        const newlyFulfilledLevelIds: string[] = [];
        for (const pass of passes) {
          const data = await getPassProgressData(tx, pass, [parsed.userId]);
          const pendingIds = new Set(getPendingLevels(pass, data, parsed.userId).map((level) => level.id));
          for (const level of pass.levels.filter((item) => levelIds.includes(item.id))) {
            const previous = data.claimsByUser.get(parsed.userId)?.get(level.id);
            // Un reintento conserva la fecha original incluso si el progreso bajó después.
            if (previous?.status !== "FULFILLED" && !pendingIds.has(level.id)) {
              throw new Error("Una recompensa seleccionada ya no está disponible con el progreso actual.");
            }
            if (!previous) newlyClaimedLevelIds.push(level.id);
            if (previous?.status !== "FULFILLED") newlyFulfilledLevelIds.push(level.id);
            const record = await tx.battlePassClaim.upsert({
              where: { userId_battlePassLevelId: { userId: parsed.userId, battlePassLevelId: level.id } },
              create: {
                userId: parsed.userId, battlePassId: pass.id, battlePassLevelId: level.id,
                rewardType: "MANUAL", status: "FULFILLED", fulfilledAt: now,
              },
              update: previous?.status === "FULFILLED" ? {} : { status: "FULFILLED", fulfilledAt: now },
              select: adminBattlePassClaimSelect,
            });
            items.push(mapAdminBattlePassClaim(record));
          }
        }
        return { userId: parsed.userId, levelIds, newlyClaimedLevelIds, newlyFulfilledLevelIds, items };
      });
    } catch (error) {
      const code = error && typeof error === "object" && "code" in error ? error.code : null;
      if (attempt < 2 && (code === "P2034" || code === "P2002")) continue;
      throw error;
    }
  }
};

export const fulfillStoreBattlePassDeliveriesAction = async (input: unknown) => {
  await requireAdmin();
  return fulfillPhysicalDeliveries(input);
};

const fulfillExistingPhysicalClaim = async (input: unknown) => {
  const parsed = BattlePassClaimIdSchema.parse(input);
  const claim = await prisma.battlePassClaim.findUnique({
    where: { id: parsed.claimId }, select: { userId: true, battlePassLevelId: true, rewardType: true },
  });
  if (!claim || claim.rewardType !== "MANUAL") throw new Error("La entrega física no existe.");
  const result = await fulfillPhysicalDeliveries({ userId: claim.userId, levelIds: [claim.battlePassLevelId] });
  const item = result.items[0];
  return { id: item.id, status: item.status, fulfilledAt: item.fulfilledAt };
};

export const fulfillBattlePassClaimAction = async (input: unknown) => {
  await requireAdmin();
  return fulfillExistingPhysicalClaim(input);
};

export const fulfillStoreBattlePassDeliveryAction = async (input: unknown) => {
  await requireAdmin();
  return fulfillExistingPhysicalClaim(input);
};
