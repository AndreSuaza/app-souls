"use server";

import { auth } from "@/auth";
import { sendEmailVerification, sendPasswordResetEmail } from "@/lib/mail";
import { forgetAccountState } from "@/lib/account-session";
import { prisma } from "@/lib/prisma";
import { isSimulatorCreatorsEnabled } from "@/lib/simulator-access";
import {
  AdjustUserVictoryPointsSchema,
  AdminUserEmailActionSchema,
  AdminUsersFiltersSchema,
  BULK_ADJUST_USER_PV_MAX_USERS,
  BulkAdjustUserVictoryPointsSchema,
  SetAdminUserActiveStatusSchema,
  UpdateAdminUserRoleStatusSchema,
  UserPvAdjustmentsSchema,
} from "@/schemas";
import { nanoid } from "nanoid";
import type { Prisma } from "@prisma/client";
import { ensureActiveCompetitiveSeason } from "@/lib/competitive-season";

type ParsedAdminUsersFilters = ReturnType<typeof AdminUsersFiltersSchema.parse>;

export type AdminUserListItem = {
  id: string;
  name: string | null;
  lastname: string | null;
  email: string | null;
  nickname: string;
  role: string;
  status: string;
  emailVerified: string | null;
  victoryPoints: number;
  eloPoints: number;
  tournamentsPlayed: number;
  matchesPlayed: number;
  createdAt: string;
  updatedAt: string;
  isCurrentAdmin: boolean;
};

export type AdminUsersResult = {
  items: AdminUserListItem[];
  totalCount: number;
  totalUsers: number;
  totalPages: number;
  currentPage: number;
  perPage: number;
};

export type UserPvAdjustmentLog = {
  id: string;
  amount: number;
  previousBalance: number;
  nextBalance: number;
  reason: string;
  createdAt: string;
  admin: {
    id: string;
    nickname: string | null;
    name: string | null;
    lastname: string | null;
    email: string | null;
  };
};

const requireAdminSession = async () => {
  const session = await auth();

  if (!session?.user?.idd || session.user.role !== "admin") {
    throw new Error("No tienes permisos para administrar usuarios.");
  }

  return {
    adminId: session.user.idd,
  };
};

const buildSearchFilter = (query: string): Prisma.UserWhereInput => ({
  OR: [
    { nickname: { contains: query, mode: "insensitive" } },
    { email: { contains: query, mode: "insensitive" } },
    { name: { contains: query, mode: "insensitive" } },
    { lastname: { contains: query, mode: "insensitive" } },
  ],
});

const resolveOrderBy = (
  order: ParsedAdminUsersFilters["order"],
): Prisma.UserOrderByWithRelationInput[] => {
  switch (order) {
    case "oldest":
      return [{ createdAt: "asc" }];
    case "name-asc":
      return [{ nickname: "asc" }, { name: "asc" }];
    case "name-desc":
      return [{ nickname: "desc" }, { name: "desc" }];
    case "pv-desc":
      return [{ victoryPoints: "desc" }, { nickname: "asc" }];
    case "pv-asc":
      return [{ victoryPoints: "asc" }, { nickname: "asc" }];
    case "elo-desc":
      return [{ eloPoints: "desc" }, { nickname: "asc" }];
    case "elo-asc":
      return [{ eloPoints: "asc" }, { nickname: "asc" }];
    case "recent":
    default:
      return [{ createdAt: "desc" }];
  }
};

export const getAdminUsersAction = async (
  input?: Partial<ParsedAdminUsersFilters>,
): Promise<AdminUsersResult> => {
  const { adminId } = await requireAdminSession();
  const parsed = AdminUsersFiltersSchema.parse(input ?? {});
  const filters: Prisma.UserWhereInput[] = [];
  const query = parsed.query.trim();

  if (query) {
    filters.push(buildSearchFilter(query));
  }

  if (parsed.role !== "all") {
    filters.push({ role: parsed.role });
  }

  if (parsed.status !== "all") {
    filters.push({ status: parsed.status });
  }

  const where: Prisma.UserWhereInput =
    filters.length > 0 ? { AND: filters } : {};

  const [totalCount, totalUsers] = await Promise.all([
    prisma.user.count({ where }),
    prisma.user.count(),
  ]);
  const totalPages = Math.max(1, Math.ceil(totalCount / parsed.perPage));
  const currentPage = Math.min(parsed.page, totalPages);

  const users = await prisma.user.findMany({
    where,
    orderBy: resolveOrderBy(parsed.order),
    skip: (currentPage - 1) * parsed.perPage,
    take: parsed.perPage,
    select: {
      id: true,
      name: true,
      lastname: true,
      email: true,
      nickname: true,
      role: true,
      status: true,
      emailVerified: true,
      victoryPoints: true,
      eloPoints: true,
      tournamentsPlayed: true,
      matchesPlayed: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  return {
    items: users.map((user) => ({
      ...user,
      role: user.role,
      status: user.status,
      emailVerified: user.emailVerified?.toISOString() ?? null,
      victoryPoints: user.victoryPoints ?? 0,
      eloPoints: user.eloPoints ?? 0,
      tournamentsPlayed: user.tournamentsPlayed ?? 0,
      matchesPlayed: user.matchesPlayed ?? 0,
      createdAt: user.createdAt.toISOString(),
      updatedAt: user.updatedAt.toISOString(),
      isCurrentAdmin: user.id === adminId,
    })),
    totalCount,
    totalUsers,
    totalPages,
    currentPage,
    perPage: parsed.perPage,
  };
};

export const updateAdminUserRoleStatusAction = async (input: unknown) => {
  const { adminId } = await requireAdminSession();
  const parsed = UpdateAdminUserRoleStatusSchema.parse(input);

  if (parsed.role === "creator" && !isSimulatorCreatorsEnabled()) {
    throw new Error("El rol creador no está disponible en este entorno.");
  }

  if (
    parsed.userId === adminId &&
    (parsed.role !== "admin" || parsed.status !== "active")
  ) {
    throw new Error("No puedes quitarte el rol admin ni desactivar tu cuenta.");
  }

  const user = await prisma.user.findUnique({
    where: { id: parsed.userId },
    select: { id: true },
  });

  if (!user) {
    throw new Error("El usuario seleccionado no existe.");
  }

  const updated = await prisma.user.update({
    where: { id: parsed.userId },
    data: {
      role: parsed.role,
      status: parsed.status,
    },
    select: {
      id: true,
      role: true,
      status: true,
      updatedAt: true,
    },
  });
  forgetAccountState(updated.id);

  return {
    ok: true,
    user: {
      id: updated.id,
      role: updated.role,
      status: updated.status,
      updatedAt: updated.updatedAt.toISOString(),
    },
  };
};

export const setAdminUserActiveStatusAction = async (input: unknown) => {
  const { adminId } = await requireAdminSession();
  const parsed = SetAdminUserActiveStatusSchema.parse(input);
  const nextStatus = parsed.active ? "active" : "inactive";

  if (parsed.userId === adminId && !parsed.active) {
    throw new Error("No puedes desactivar tu propia cuenta admin.");
  }

  const user = await prisma.user.findUnique({
    where: { id: parsed.userId },
    select: { id: true },
  });

  if (!user) {
    throw new Error("El usuario seleccionado no existe.");
  }

  const updated = await prisma.user.update({
    where: { id: parsed.userId },
    data: { status: nextStatus },
    select: {
      id: true,
      status: true,
      updatedAt: true,
    },
  });
  forgetAccountState(updated.id);

  return {
    ok: true,
    user: {
      id: updated.id,
      status: updated.status,
      updatedAt: updated.updatedAt.toISOString(),
    },
  };
};

export const sendAdminPasswordResetEmailAction = async (input: unknown) => {
  await requireAdminSession();
  const parsed = AdminUserEmailActionSchema.parse(input);

  const user = await prisma.user.findUnique({
    where: { id: parsed.userId },
    select: {
      id: true,
      email: true,
      status: true,
    },
  });

  if (!user) {
    throw new Error("El usuario seleccionado no existe.");
  }

  if (!user.email) {
    throw new Error("El usuario no tiene correo registrado.");
  }

  if (user.status !== "active") {
    throw new Error("Solo puedes enviar recuperación a usuarios activos.");
  }

  const token = nanoid();

  await prisma.verificationToken.deleteMany({
    where: { identifier: user.email },
  });

  await prisma.verificationToken.create({
    data: {
      identifier: user.email,
      token,
      expires: new Date(Date.now() + 1000 * 60 * 30),
    },
  });

  const sent = await sendPasswordResetEmail(user.email, token);
  if ("error" in sent && sent.error) {
    throw new Error("No se pudo enviar el correo de recuperación.");
  }

  return { ok: true };
};

export const resendAdminVerificationEmailAction = async (input: unknown) => {
  await requireAdminSession();
  const parsed = AdminUserEmailActionSchema.parse(input);

  const user = await prisma.user.findUnique({
    where: { id: parsed.userId },
    select: {
      id: true,
      email: true,
      emailVerified: true,
    },
  });

  if (!user) {
    throw new Error("El usuario seleccionado no existe.");
  }

  if (!user.email) {
    throw new Error("El usuario no tiene correo registrado.");
  }

  if (user.emailVerified) {
    throw new Error("El correo de este usuario ya esta verificado.");
  }

  const token = nanoid();

  await prisma.verificationToken.deleteMany({
    where: { identifier: user.email },
  });

  await prisma.verificationToken.create({
    data: {
      identifier: user.email,
      token,
      expires: new Date(Date.now() + 1000 * 60 * 60 * 24),
    },
  });

  const sent = await sendEmailVerification(user.email, token);
  if ("error" in sent && sent.error) {
    throw new Error("No se pudo enviar el correo de verificacion.");
  }

  return { ok: true };
};

export const adjustUserVictoryPointsAction = async (input: unknown) => {
  const { adminId } = await requireAdminSession();
  const parsed = AdjustUserVictoryPointsSchema.parse(input);

  const result = await prisma.$transaction(async (tx) => {
    const season = await ensureActiveCompetitiveSeason(tx);
    const user = await tx.user.findUnique({
      where: { id: parsed.userId },
      select: { id: true, victoryPoints: true },
    });

    if (!user) {
      throw new Error("El usuario seleccionado no existe.");
    }

    const previousBalance = user.victoryPoints ?? 0;
    const nextBalance = previousBalance + parsed.amount;

    if (nextBalance < 0) {
      throw new Error("El usuario no puede quedar con PV negativos.");
    }

    const updatedUser = await tx.user.update({
      where: { id: user.id },
      data: {
        victoryPoints: nextBalance,
      },
      select: {
        id: true,
        victoryPoints: true,
        updatedAt: true,
      },
    });

    const adjustment = await tx.victoryPointAdjustment.create({
      data: {
        userId: user.id,
        adminId,
        amount: parsed.amount,
        previousBalance,
        nextBalance,
        reason: parsed.reason,
        competitiveSeasonId: season.id,
      },
      select: {
        id: true,
        amount: true,
        previousBalance: true,
        nextBalance: true,
        reason: true,
        createdAt: true,
      },
    });

    return { updatedUser, adjustment };
  });

  return {
    ok: true,
    victoryPoints: result.updatedUser.victoryPoints ?? 0,
    updatedAt: result.updatedUser.updatedAt.toISOString(),
    adjustment: {
      ...result.adjustment,
      createdAt: result.adjustment.createdAt.toISOString(),
    },
  };
};

export const bulkAdjustUserVictoryPointsAction = async (input: unknown) => {
  const { adminId } = await requireAdminSession();
  const parsed = BulkAdjustUserVictoryPointsSchema.parse(input);

  const result = await prisma.$transaction(async (tx) => {
    const season = await ensureActiveCompetitiveSeason(tx);
    const users = await tx.user.findMany({
      where: { id: { in: parsed.selection.userIds } },
      select: {
        id: true,
        victoryPoints: true,
      },
    });

    if (users.length === 0) {
      throw new Error("No hay usuarios para ajustar.");
    }

    if (users.length > BULK_ADJUST_USER_PV_MAX_USERS) {
      throw new Error(
        `No puedes ajustar mas de ${BULK_ADJUST_USER_PV_MAX_USERS} usuarios a la vez.`,
      );
    }

    const userIds = users.map((user) => user.id);
    const isSubtract = parsed.operation === "subtract";
    const adjustmentRows = users.flatMap((user) => {
      const previousBalance = user.victoryPoints ?? 0;
      const nextBalance = isSubtract
        ? Math.max(previousBalance - parsed.amount, 0)
        : previousBalance + parsed.amount;
      const appliedAmount = nextBalance - previousBalance;

      // No registramos movimientos sin cambios, por ejemplo usuarios que ya tienen 0 PV.
      if (appliedAmount === 0) return [];

      return [{
        userId: user.id,
        adminId,
        amount: appliedAmount,
        previousBalance,
        nextBalance,
        reason: parsed.reason,
        competitiveSeasonId: season.id,
      }];
    });

    if (isSubtract) {
      const decrementIds = users
        .filter((user) => (user.victoryPoints ?? 0) >= parsed.amount)
        .map((user) => user.id);
      const zeroBalanceIds = users
        .filter((user) => {
          const balance = user.victoryPoints ?? 0;
          return balance > 0 && balance < parsed.amount;
        })
        .map((user) => user.id);

      // Agrupa los casos para mantener el lote eficiente sin dejar saldos negativos.
      if (decrementIds.length > 0) {
        await tx.user.updateMany({
          where: { id: { in: decrementIds } },
          data: { victoryPoints: { decrement: parsed.amount } },
        });
      }
      if (zeroBalanceIds.length > 0) {
        await tx.user.updateMany({
          where: { id: { in: zeroBalanceIds } },
          data: { victoryPoints: 0 },
        });
      }
    } else {
      // Evita 2 consultas por usuario dentro de la transaccion; con 100 usuarios
      // el flujo anterior expiraba el timeout interactivo de Prisma.
      await tx.user.updateMany({
        where: { id: { in: userIds } },
        data: { victoryPoints: { increment: parsed.amount } },
      });
    }

    if (adjustmentRows.length > 0) {
      await tx.victoryPointAdjustment.createMany({ data: adjustmentRows });
    }

    return {
      affectedCount: adjustmentRows.length,
      skippedCount: users.length - adjustmentRows.length,
      totalAdjusted: adjustmentRows.reduce(
        (total, adjustment) => total + Math.abs(adjustment.amount),
        0,
      ),
    };
  });

  return {
    ok: true,
    affectedCount: result.affectedCount,
    skippedCount: result.skippedCount,
    totalAdjusted: result.totalAdjusted,
    amount: parsed.amount,
    operation: parsed.operation,
    selectionMode: "selected" as const,
  };
};

export const getUserPvAdjustmentsAction = async (
  input: unknown,
): Promise<UserPvAdjustmentLog[]> => {
  await requireAdminSession();
  const parsed = UserPvAdjustmentsSchema.parse(input);

  const adjustments = await prisma.victoryPointAdjustment.findMany({
    where: { userId: parsed.userId },
    orderBy: { createdAt: "desc" },
    take: parsed.limit,
    select: {
      id: true,
      amount: true,
      previousBalance: true,
      nextBalance: true,
      reason: true,
      createdAt: true,
      admin: {
        select: {
          id: true,
          nickname: true,
          name: true,
          lastname: true,
          email: true,
        },
      },
    },
  });

  return adjustments.map((adjustment) => ({
    ...adjustment,
    createdAt: adjustment.createdAt.toISOString(),
  }));
};
