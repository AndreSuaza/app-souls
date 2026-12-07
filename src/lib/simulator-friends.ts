import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getAvatarUrl } from "@/utils/avatar-image";
import {
  changeFriendship,
  FriendshipError,
  relationship,
  type FriendshipAction,
} from "@/logic/simulator-friendship";

const publicFields = { id: true, nickname: true, image: true } as const;
const pairId = (a: string, b: string) => [a, b].sort().join(":");
const player = (
  { id, nickname, image }: { id: string; nickname: string; image: string },
  date?: Date | null,
  privacy?: { showPresence: boolean; allowSpectators: boolean },
) => ({
  id,
  nickname,
  avatarUrl: getAvatarUrl(image),
  lastSeenAt: privacy?.showPresence === false ? null : date?.toISOString() ?? null,
  presenceVisible: privacy?.showPresence ?? true,
  canSpectate: privacy?.allowSpectators ?? true,
});

export async function listFriends(me: string) {
  const pairs = await prisma.simulatorFriendship.findMany({
    where: { members: { has: me } },
    select: { members: true, requestedBy: true, blockedBy: true },
  });
  const byId = new Map(
    pairs
      .filter((p) => !p.blockedBy.length || p.blockedBy.includes(me))
      .map((p) => [p.members.find((id) => id !== me)!, p]),
  );
  const friendIds = [...byId]
    .filter(([, p]) => !p.requestedBy && !p.blockedBy.length)
    .map(([id]) => id);
  const [users, profiles] = await Promise.all([
    byId.size
      ? prisma.user.findMany({
          where: { id: { in: [...byId.keys()] }, status: "active" },
          select: publicFields,
        })
      : [],
    friendIds.length
      ? prisma.simulatorSocialProfile.findMany({
          where: { userId: { in: friendIds } },
          select: {
            userId: true,
            lastSeenAt: true,
            showPresence: true,
            allowSpectators: true,
          },
        })
      : [],
  ]);
  const profileById = new Map(profiles.map((p) => [p.userId, p]));
  type Player = ReturnType<typeof player>;
  const result: Record<"friends" | "received" | "sent" | "blocked", Player[]> =
    {
      friends: [],
      received: [],
      sent: [],
      blocked: [],
    };
  for (const user of users) {
    const state = relationship(me, user.id, byId.get(user.id));
    const socialProfile = profileById.get(user.id);
    const privacy = socialProfile
      ? {
          showPresence: socialProfile.showPresence ?? true,
          allowSpectators: socialProfile.allowSpectators ?? true,
        }
      : undefined;
    if (state === "friend")
      result.friends.push(player(user, socialProfile?.lastSeenAt, privacy));
    else if (state === "received" || state === "sent" || state === "blocked")
      result[state].push(player(user, null, privacy));
  }
  return result;
}

export async function searchPlayers(me: string, query: string) {
  const exactNickname = query.trim();
  const matches = await prisma.user.findMany({
    where: {
      status: "active",
      id: { not: me },
      nickname: { equals: exactNickname, mode: "insensitive" },
    },
    take: 1,
    select: publicFields,
  });
  if (!matches.length) return { users: [] };
  const pairs = await prisma.simulatorFriendship.findMany({
    where: { id: { in: matches.map((user) => pairId(me, user.id)) } },
    select: { id: true, requestedBy: true, blockedBy: true },
  });
  const users = matches.flatMap((user) => {
    const pair = pairs.find((p) => p.id === pairId(me, user.id));
    if (pair?.blockedBy.some((id) => id !== me)) return [];
    return [{ ...player(user), relationship: relationship(me, user.id, pair) }];
  });
  return { users };
}

// La versión aleatoria permite regenerar un enlace sin guardar su firma en la base.
function signLink(userId: string, version: string) {
  const secret = process.env.SIMULATOR_TOKEN_SECRET;
  if (!secret || secret.length < 32)
    throw new Error("SIMULATOR_TOKEN_SECRET inválido");
  const signature = createHmac("sha256", secret)
    .update("friend-invite:v1:" + userId + ":" + version)
    .digest("base64url");
  return userId + "." + signature;
}

async function verifyLink(db: Prisma.TransactionClient, token: string) {
  const [userId] = token.split(".");
  const profile = await db.simulatorSocialProfile.findUnique({
    where: { userId },
    select: { linkVersion: true },
  });
  if (
    !profile?.linkVersion ||
    !timingSafeEqual(
      Buffer.from(token),
      Buffer.from(signLink(userId, profile.linkVersion)),
    )
  ) {
    throw new FriendshipError("Este enlace ya no es válido.", 404);
  }
  return userId;
}

export async function previewLink(me: string, token: string) {
  const id = await verifyLink(prisma, token);
  const [user, pair] = await Promise.all([
    prisma.user.findUnique({
      where: { id, status: "active" },
      select: publicFields,
    }),
    prisma.simulatorFriendship.findUnique({ where: { id: pairId(me, id) } }),
  ]);
  if (!user || pair?.blockedBy.length)
    throw new FriendshipError("Jugador no disponible.", 404);
  return {
    user: { ...player(user), relationship: relationship(me, id, pair) },
  };
}

// Un envío recíproco o un bloqueo simultáneo debe reevaluarse contra el nuevo estado.
async function atomic<T>(
  operation: (db: Prisma.TransactionClient) => Promise<T>,
): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await prisma.$transaction(operation, { timeout: 10000 });
    } catch (error) {
      if (
        attempt >= 2 ||
        !(error instanceof Prisma.PrismaClientKnownRequestError) ||
        !["P2002", "P2034"].includes(error.code)
      )
        throw error;
    }
  }
}

export function personalLink(userId: string, regenerate: boolean) {
  return atomic(async (db) => {
    const where = { userId };
    const profile = await db.simulatorSocialProfile.findUnique({
      where,
      select: { linkVersion: true },
    });
    if (profile?.linkVersion && !regenerate)
      return { token: signLink(userId, profile.linkVersion) };
    const linkVersion = randomBytes(32).toString("hex");
    await db.simulatorSocialProfile.upsert({
      where,
      create: { userId, linkVersion },
      update: { linkVersion },
      select: { userId: true },
    });
    return { token: signLink(userId, linkVersion) };
  });
}

export function mutateFriendship(
  me: string,
  action: FriendshipAction,
  target: string,
) {
  return atomic(async (db) => {
    const peerId = action === "redeem" ? await verifyLink(db, target) : target;
    const id = pairId(me, peerId);
    const peer = await db.user.findUnique({
      where: { id: peerId, status: "active" },
      select: { id: true },
    });
    if (!peer) throw new FriendshipError("Jugador no disponible.", 404);
    const pair = await db.simulatorFriendship.findUnique({ where: { id } });
    const data = changeFriendship(me, peerId, pair, action);
    const select = { id: true };
    if (!data) await db.simulatorFriendship.delete({ where: { id }, select });
    else if (pair)
      await db.simulatorFriendship.update({ where: { id }, data, select });
    else
      await db.simulatorFriendship.create({
        data: { id, members: [me, peerId], ...data },
        select,
      });
    return { ok: true, peerId };
  });
}

export async function isFriend(me: string, peerId: string) {
  const pair = await prisma.simulatorFriendship.findUnique({
    where: { id: pairId(me, peerId) },
  });
  return { isFriend: relationship(me, peerId, pair) === "friend" };
}

export async function recordDisconnect(userId: string) {
  const lastSeenAt = new Date();
  await prisma.simulatorSocialProfile.upsert({
    where: { userId },
    create: { userId, lastSeenAt },
    update: { lastSeenAt },
    select: { userId: true },
  });
  return { ok: true };
}
