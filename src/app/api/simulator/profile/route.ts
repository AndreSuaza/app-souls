import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { verifySimulatorToken } from "@/lib/simulator-token";
import { simulatorCorsHeaders, simulatorOptionsResponse } from "@/lib/simulator-cors";
import { relationship } from "@/logic/simulator-friendship";
import { getAvatarUrl } from "@/utils/avatar-image";
import { getProfileBannerUrl } from "@/utils/profile-banner";
import { getProfileFrameUrl } from "@/utils/profile-frame";
import { toAssetPath } from "@/utils/asset-path";
import { resolveCardImageUrl } from "@/utils/card-image";

export const runtime = "nodejs";

const objectId = z.string().regex(/^[a-f\d]{24}$/i);
const updateSchema = z
  .object({
    name: z.string().trim().max(80).optional(),
    lastname: z.string().trim().max(80).optional(),
    avatarId: objectId.optional(),
    bannerId: objectId.nullable().optional(),
    frameId: objectId.nullable().optional(),
    showPresence: z.boolean().optional(),
    allowSpectators: z.boolean().optional(),
  })
  .strict()
  .refine((value) => Object.keys(value).length > 0, "No hay cambios para guardar.");

const pageSchema = z.object({
  id: objectId.optional(),
  nickname: z.string().trim().min(1).max(40).optional(),
  page: z.coerce.number().int().min(1).max(1000).default(1),
  pageSize: z.coerce.number().int().min(1).max(12).default(6),
});

const getToken = (request: Request) =>
  request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? "";

const publicDeckWhere = (userId: string) => ({
  userId,
  visible: true,
  AND: [{ OR: [{ isAdminDeck: false }, { isAdminDeck: { isSet: false } }] }],
});

function json(request: Request, body: unknown, status = 200) {
  return NextResponse.json(body, {
    status,
    headers: {
      ...simulatorCorsHeaders(request.headers.get("origin")),
      "Cache-Control": "private, no-store",
    },
  });
}

async function ownedCosmetic(userId: string, id: string | null | undefined, type: "AVATAR" | "BANNER" | "FRAME") {
  if (!id) return null;
  const cosmetic = await prisma.avatar.findUnique({
    where: { id },
    select: { id: true, imageUrl: true, type: true, availability: true },
  });
  if (!cosmetic || cosmetic.type !== type) throw new Error("El cosmético seleccionado no es válido.");
  if (cosmetic.availability && cosmetic.availability !== "PUBLIC") {
    const owned = await prisma.userAvatar.findFirst({
      where: { userId, avatarId: id, unlocked: true },
      select: { id: true },
    });
    if (!owned) throw new Error("No tienes este cosmético disponible.");
  }
  return toAssetPath(cosmetic.imageUrl);
}

async function loadProfile(me: string, nickname: string | undefined, id: string | undefined, page: number, pageSize: number) {
  const user = await prisma.user.findFirst({
    where: id
      ? { id, status: "active" }
      : nickname
      ? { nickname: { equals: nickname, mode: "insensitive" }, status: "active" }
      : { id: me, status: "active" },
    select: {
      id: true,
      nickname: true,
      name: true,
      lastname: true,
      image: true,
      bannerImage: true,
      frameImage: true,
      eloPoints: true,
      victoryPoints: true,
      matchesPlayed: true,
      tournamentsPlayed: true,
      simulatorSocialProfile: {
        select: { showPresence: true, allowSpectators: true, lastSeenAt: true },
      },
    },
  });
  if (!user) return null;

  const [totalDecks, decks, pair] = await Promise.all([
    prisma.deck.count({ where: publicDeckWhere(user.id) }),
    prisma.deck.findMany({
      where: publicDeckWhere(user.id),
      select: { id: true, name: true, imagen: true, cards: true, tokenCards: true, cardsNumber: true, tokenCardsNumber: true, likesCount: true, updatedAt: true },
      orderBy: [{ updatedAt: "desc" }, { id: "desc" }],
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    user.id === me
      ? null
      : prisma.simulatorFriendship.findUnique({
          where: { id: [me, user.id].sort().join(":") },
          select: { requestedBy: true, blockedBy: true },
        }),
  ]);

  const privacy = {
    showPresence: user.simulatorSocialProfile?.showPresence ?? true,
    allowSpectators: user.simulatorSocialProfile?.allowSpectators ?? true,
    lastSeenAt: user.simulatorSocialProfile?.lastSeenAt ?? null,
  };
  return {
    id: user.id,
    nickname: user.nickname,
    name: user.name,
    lastname: user.lastname,
    avatarUrl: getAvatarUrl(user.image),
    bannerUrl: getProfileBannerUrl(user.bannerImage),
    frameUrl: getProfileFrameUrl(user.frameImage),
    metrics: {
      eloPoints: user.eloPoints,
      victoryPoints: user.victoryPoints,
      matchesPlayed: user.matchesPlayed,
      tournamentsPlayed: user.tournamentsPlayed,
    },
    publicDecks: {
      items: decks.map((deck) => ({
        id: deck.id,
        decklist: deck.cards,
        tokenDecklist: deck.tokenCards ?? "",
        name: deck.name,
        imageUrl: deck.imagen ? resolveCardImageUrl(/^https?:\/\//i.test(deck.imagen) ? { imageUrl: deck.imagen } : { imageKey: deck.imagen }) : null,
        mainDeckCount: deck.cardsNumber,
        tokenDeckCount: deck.tokenCardsNumber,
        likesCount: deck.likesCount,
        updatedAt: deck.updatedAt.toISOString(),
      })),
      page,
      pageSize,
      total: totalDecks,
      totalPages: Math.max(1, Math.ceil(totalDecks / pageSize)),
    },
    relationship: relationship(me, user.id, pair),
    presenceVisible: privacy.showPresence,
    lastSeenAt: privacy.showPresence ? privacy.lastSeenAt?.toISOString() ?? null : null,
    canSpectate: user.id !== me && privacy.allowSpectators,
    privacy: user.id === me
      ? { showPresence: privacy.showPresence, allowSpectators: privacy.allowSpectators }
      : null,
  };
}

export async function OPTIONS(request: Request) {
  return simulatorOptionsResponse(request, "GET, PUT, OPTIONS");
}

export async function GET(request: Request) {
  const session = verifySimulatorToken(getToken(request));
  if (!session) return json(request, { error: "Token de simulador inválido." }, 401);
  const params = Object.fromEntries(new URL(request.url).searchParams.entries());
  const parsed = pageSchema.safeParse(params);
  if (!parsed.success) return json(request, { error: "Parámetros de perfil inválidos." }, 400);
  const profile = await loadProfile(session.userId, parsed.data.nickname, parsed.data.id, parsed.data.page, parsed.data.pageSize);
  if (!profile) return json(request, { error: "Perfil no disponible." }, 404);
  return json(request, { profile });
}

export async function PUT(request: Request) {
  const session = verifySimulatorToken(getToken(request));
  if (!session) return json(request, { error: "Token de simulador inválido." }, 401);
  const parsed = updateSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return json(request, { error: parsed.error.issues[0]?.message ?? "Perfil inválido." }, 400);
  try {
    const data = parsed.data;
    const nextAvatar = await ownedCosmetic(session.userId, data.avatarId, "AVATAR");
    const nextBanner = data.bannerId === null ? null : await ownedCosmetic(session.userId, data.bannerId, "BANNER");
    const nextFrame = data.frameId === null ? null : await ownedCosmetic(session.userId, data.frameId, "FRAME");
    await prisma.user.update({
      where: { id: session.userId },
      data: {
        ...(data.name !== undefined ? { name: data.name || null } : {}),
        ...(data.lastname !== undefined ? { lastname: data.lastname || null } : {}),
        ...(data.avatarId !== undefined ? { image: nextAvatar! } : {}),
        ...(data.bannerId !== undefined ? { bannerImage: nextBanner } : {}),
        ...(data.frameId !== undefined ? { frameImage: nextFrame } : {}),
        ...(data.showPresence !== undefined || data.allowSpectators !== undefined
          ? {
              simulatorSocialProfile: {
                upsert: {
                  create: {
                    showPresence: data.showPresence ?? true,
                    allowSpectators: data.allowSpectators ?? true,
                  },
                  update: {
                    ...(data.showPresence !== undefined ? { showPresence: data.showPresence } : {}),
                    ...(data.allowSpectators !== undefined ? { allowSpectators: data.allowSpectators } : {}),
                  },
                },
              },
            }
          : {}),
      },
      select: { id: true },
    });
    const profile = await loadProfile(session.userId, undefined, session.userId, 1, 6);
    return json(request, { profile });
  } catch (error) {
    return json(request, { error: error instanceof Error ? error.message : "No se pudo actualizar el perfil." }, 400);
  }
}
