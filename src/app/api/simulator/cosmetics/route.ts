import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { EMOTE_DECK_SIZE, resolveEmoteDeck } from "@/logic/emote-deck";
import { withAssetImageUrl } from "@/utils/asset-path";
import { simulatorCorsHeaders, simulatorOptionsResponse } from "@/lib/simulator-cors";
import { verifySimulatorToken } from "@/lib/simulator-token";

export const runtime = "nodejs";

const getToken = (request: Request) =>
  request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? "";

export async function OPTIONS(request: Request) {
  return simulatorOptionsResponse(request, "GET, PUT, OPTIONS");
}

const saveSchema = z.object({
  emoteDeck: z.array(z.string().regex(/^[a-f0-9]{24}$/)).max(EMOTE_DECK_SIZE)
    .refine((ids) => new Set(ids).size === ids.length),
}).strict();

const cosmeticSelect = { id: true, name: true, imageUrl: true, type: true, rarity: true } as const;

async function loadCollection(userId: string) {
  const [user, publicItems] = await Promise.all([
    prisma.user.findUnique({
      where: { id: userId },
      select: {
        status: true, emoteDeck: true,
        userAvatar: {
          where: { unlocked: true },
          select: { createdAt: true, avatar: { select: cosmeticSelect } },
          orderBy: [{ createdAt: "asc" }, { avatarId: "asc" }],
        },
      },
    }),
    prisma.avatar.findMany({
      where: { OR: [{ availability: "PUBLIC" }, { availability: null }, { availability: { isSet: false } }] },
      select: cosmeticSelect,
      orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    }),
  ]);
  if (!user || user.status !== "active") return null;
  const itemsById = new Map<string, (typeof publicItems)[number] & { unlockedAt: string | null }>();
  for (const { avatar, createdAt } of user.userAvatar) {
    if (!itemsById.has(avatar.id)) itemsById.set(avatar.id, { ...withAssetImageUrl(avatar), unlockedAt: createdAt.toISOString() });
  }
  for (const avatar of publicItems) {
    if (!itemsById.has(avatar.id)) itemsById.set(avatar.id, { ...withAssetImageUrl(avatar), unlockedAt: null });
  }
  const items = [...itemsById.values()];
  return { items, eligible: items.filter((item) => item.type === "STICKER").map((item) => item.id), saved: user.emoteDeck };
}

async function handleCollection(request: Request, save: boolean) {
  const headers = { ...simulatorCorsHeaders(request.headers.get("origin")), "Cache-Control": "private, no-store" };
  const session = await verifySimulatorToken(getToken(request));
  if (!session) {
    return NextResponse.json({ error: "Token de simulador inválido." }, { status: 401, headers });
  }

  let requested: string[] | undefined;
  if (save) {
    const parsed = saveSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return NextResponse.json({ error: "Selecciona hasta seis stickers distintos." }, { status: 400, headers });
    requested = parsed.data.emoteDeck;
  }
  const collection = await loadCollection(session.userId);
  if (!collection) return NextResponse.json({ error: "Cuenta no disponible." }, { status: 403, headers });
  const { items, eligible, saved } = collection;
  if (requested?.some((id) => !eligible.includes(id))) {
    return NextResponse.json({ error: "Solo puedes equipar stickers disponibles en tu colección." }, { status: 400, headers });
  }
  const emoteDeck = resolveEmoteDeck(requested ?? saved, eligible);
  if (requested) {
    await prisma.user.update({ where: { id: session.userId }, data: { emoteDeck }, select: { id: true } });
  }
  return NextResponse.json({ items, emoteDeck }, { headers });
}

export async function GET(request: Request) {
  return handleCollection(request, false);
}

export async function PUT(request: Request) {
  return handleCollection(request, true);
}

