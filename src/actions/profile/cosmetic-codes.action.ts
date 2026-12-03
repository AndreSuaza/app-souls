"use server";

import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { withAssetImageUrl } from "@/utils/asset-path";
import {
  AdminCosmeticCodesQuerySchema,
  GenerateCosmeticCodesSchema,
  RedeemCosmeticCodeSchema,
  ReadCosmeticCodesSchema,
  RevokeCosmeticCodeSchema,
  type RedeemCosmeticCodeInput,
} from "@/schemas";
import {
  cosmeticCodePreview,
  deriveCosmeticCode,
  hashCosmeticCode,
  normalizeCosmeticCode,
  recoverableBatchPrefix,
} from "@/lib/cosmetic-codes";
import type { CosmeticCodeChannel, Prisma } from "@prisma/client";
import { randomBytes, randomUUID } from "node:crypto";

const requireAdminSession = async () => {
  const session = await auth();
  if (!session?.user?.idd || session.user.role !== "admin") {
    throw new Error("No tienes permisos para administrar códigos cosméticos.");
  }
  return session.user.idd;
};

const resolveSessionUserId = async () => {
  const session = await auth();
  if (!session?.user?.idd && !session?.user?.email) {
    throw new Error("Debes iniciar sesión para canjear códigos.");
  }
  if (session.user.idd) return session.user.idd;
  const user = await prisma.user.findUnique({
    where: { email: session.user.email ?? undefined },
    select: { id: true },
  });
  if (!user) throw new Error("No se pudo identificar el usuario.");
  return user.id;
};

const parseExpiration = (value?: string | null) => {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime()) || date.getTime() <= Date.now()) {
    throw new Error("La fecha de vencimiento debe ser válida y futura.");
  }
  return date;
};

export type CosmeticRedemptionResult = {
  ok: true;
  alreadyRedeemed: boolean;
  avatar: { id: string; name: string; imageUrl: string; type: string };
};

export const redeemCosmeticCodeForUser = async (
  userId: string,
  input: RedeemCosmeticCodeInput,
  channel: CosmeticCodeChannel,
): Promise<CosmeticRedemptionResult> => {
  const parsed = RedeemCosmeticCodeSchema.parse(input);
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, status: true },
  });
  if (!user || user.status !== "active") throw new Error("La cuenta no puede canjear códigos.");
  const normalized = normalizeCosmeticCode(parsed.code);
  const codeHash = hashCosmeticCode(normalized);
  const existingRequest = await prisma.cosmeticCodeRedemption.findUnique({
    where: { requestId: parsed.requestId },
    select: {
      avatar: { select: { id: true, name: true, imageUrl: true, type: true } },
      userId: true,
    },
  });

  if (existingRequest) {
    if (existingRequest.userId !== userId) {
      throw new Error("La solicitud de canje no pertenece a este usuario.");
    }
    return { ok: true, alreadyRedeemed: true, avatar: withAssetImageUrl(existingRequest.avatar) };
  }

  const now = new Date();
  return prisma.$transaction(async (tx) => {
    const code = await tx.cosmeticCode.findUnique({
      where: { codeHash },
      select: {
        id: true,
        status: true,
        expiresAt: true,
        avatarId: true,
        avatar: { select: { id: true, name: true, imageUrl: true, type: true } },
      },
    });

    if (!code) throw new Error("El código no existe o no es válido.");
    if (code.status === "REVOKED") throw new Error("Este código fue revocado.");
    if (code.status === "REDEEMED") throw new Error("Este código ya fue utilizado.");
    if (code.expiresAt && code.expiresAt <= now) throw new Error("Este código ya expiró.");

    const alreadyOwned = await tx.userAvatar.findFirst({
      where: { userId, avatarId: code.avatarId, unlocked: true },
      select: { id: true },
    });
    if (alreadyOwned) {
      throw new Error("Ya tienes este cosmético desbloqueado. El código sigue disponible.");
    }

    const claimed = await tx.cosmeticCode.updateMany({
      where: { id: code.id, status: "ACTIVE" },
      data: { status: "REDEEMED", redeemedAt: now, redeemedById: userId },
    });
    if (claimed.count !== 1) throw new Error("Este código acaba de ser utilizado. Intenta con otro.");

    await tx.userAvatar.create({
      data: {
        userId,
        avatarId: code.avatarId,
        unlocked: true,
        source: "PROMO",
        note: `Canje de código (${channel.toLowerCase()})`,
      },
    });
    await tx.cosmeticCodeRedemption.create({
      data: {
        codeId: code.id,
        userId,
        avatarId: code.avatarId,
        channel,
        requestId: parsed.requestId,
        redeemedAt: now,
      },
    });

    return { ok: true, alreadyRedeemed: false, avatar: withAssetImageUrl(code.avatar) };
  });
};

export const redeemCosmeticCodeAction = async (input: RedeemCosmeticCodeInput) => {
  const userId = await resolveSessionUserId();
  return redeemCosmeticCodeForUser(userId, input, "APP");
};

export const getAdminCosmeticCodeOptionsAction = async () => {
  await requireAdminSession();
  const options = await prisma.avatar.findMany({
    where: { availability: { not: "PUBLIC" } },
    select: { id: true, name: true, imageUrl: true, type: true, rarity: true },
    orderBy: [{ type: "asc" }, { name: "asc" }],
  });
  return options.map(withAssetImageUrl);
};

export const getAdminCosmeticCodesAction = async (input: unknown = {}) => {
  await requireAdminSession();
  const parsed = AdminCosmeticCodesQuerySchema.parse(input);
  const now = new Date();
  const where: Prisma.CosmeticCodeWhereInput =
    parsed.status === "EXPIRED"
      ? { status: "ACTIVE", expiresAt: { lte: now } }
      : parsed.status === "ALL"
        ? {}
        : { status: parsed.status };
  const [total, items] = await Promise.all([
    prisma.cosmeticCode.count({ where }),
    prisma.cosmeticCode.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (parsed.page - 1) * parsed.pageSize,
      take: parsed.pageSize,
      select: {
        id: true,
        codePreview: true,
        batchId: true,
        campaign: true,
        status: true,
        expiresAt: true,
        redeemedAt: true,
        revokedAt: true,
        createdAt: true,
        avatar: { select: { id: true, name: true, imageUrl: true, type: true } },
        redeemedBy: { select: { id: true, nickname: true } },
      },
    }),
  ]);
  return {
    total,
    page: parsed.page,
    pageSize: parsed.pageSize,
    items: items.map((item) => ({
      ...item,
      canRecover: item.batchId.startsWith(recoverableBatchPrefix),
      avatar: withAssetImageUrl(item.avatar),
      status: item.status === "ACTIVE" && item.expiresAt && item.expiresAt <= now ? "EXPIRED" : item.status,
      expiresAt: item.expiresAt?.toISOString() ?? null,
      redeemedAt: item.redeemedAt?.toISOString() ?? null,
      revokedAt: item.revokedAt?.toISOString() ?? null,
      createdAt: item.createdAt.toISOString(),
    })),
  };
};

export const generateCosmeticCodesAction = async (input: unknown) => {
  const adminId = await requireAdminSession();
  const parsed = GenerateCosmeticCodesSchema.parse(input);
  const expiresAt = parseExpiration(parsed.expiresAt);
  const avatar = await prisma.avatar.findUnique({
    where: { id: parsed.avatarId },
    select: { id: true, name: true, imageUrl: true, type: true },
  });
  if (!avatar) throw new Error("El cosmético seleccionado no existe.");

  const batchId = recoverableBatchPrefix + randomUUID();
  const generated: Array<{ id: string; code: string; codeHash: string; codePreview: string }> = [];
  const hashes = new Set<string>();
  while (generated.length < parsed.quantity) {
    const id = randomBytes(12).toString("hex");
    const code = deriveCosmeticCode(batchId, id);
    const codeHash = hashCosmeticCode(code);
    if (hashes.has(codeHash)) continue;
    hashes.add(codeHash);
    generated.push({ id, code, codeHash, codePreview: cosmeticCodePreview(code) });
  }

  await prisma.cosmeticCode.createMany({
    data: generated.map((item) => ({
      id: item.id,
      avatarId: avatar.id,
      codeHash: item.codeHash,
      codePreview: item.codePreview,
      batchId,
      campaign: parsed.campaign || null,
      expiresAt,
      createdById: adminId,
    })),
  });

  return {
    batchId,
    avatar: withAssetImageUrl(avatar),
    expiresAt: expiresAt?.toISOString() ?? null,
    codes: generated.map(({ code, codePreview }) => ({ code, codePreview })),
  };
};

export const readAdminCosmeticCodesAction = async (input: unknown) => {
  await requireAdminSession();
  const where = ReadCosmeticCodesSchema.parse(input);
  const rows = await prisma.cosmeticCode.findMany({
    where,
    select: { id: true, batchId: true, codeHash: true, status: true, expiresAt: true },
    orderBy: { id: "asc" },
  });
  if (!rows.length) throw new Error("No se encontraron códigos.");
  const now = new Date();
  return rows.map((row) => {
    if (!row.batchId.startsWith(recoverableBatchPrefix)) {
      throw new Error("Los códigos de este lote antiguo solo están disponibles en su descarga original.");
    }
    const code = deriveCosmeticCode(row.batchId, row.id);
    if (hashCosmeticCode(code) !== row.codeHash) {
      throw new Error("La clave actual no corresponde al lote.");
    }
    const status = row.status === "ACTIVE" && row.expiresAt && row.expiresAt <= now ? "EXPIRED" : row.status;
    return { code, status };
  });
};

export const revokeCosmeticCodeAction = async (input: unknown) => {
  await requireAdminSession();
  const parsed = RevokeCosmeticCodeSchema.parse(input);
  const result = await prisma.cosmeticCode.updateMany({
    where: { id: parsed.id, status: "ACTIVE" },
    data: { status: "REVOKED", revokedAt: new Date() },
  });
  if (result.count !== 1) throw new Error("El código ya no está activo.");
  return { ok: true };
};

