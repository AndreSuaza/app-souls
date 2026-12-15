import { NextResponse } from "next/server";
import { createHmac, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { verifySimulatorToken } from "@/lib/simulator-token";
import { FriendshipError } from "@/logic/simulator-friendship";
import {
  listFriends,
  searchPlayers,
  isFriend,
  personalLink,
  previewLink,
  recordDisconnect,
  mutateFriendship,
} from "@/lib/simulator-friends";

export const runtime = "nodejs";
const schema = z.discriminatedUnion("action", [
  z.object({ action: z.enum(["list", "link", "regenerate", "seen"]) }),
  z.object({
    action: z.literal("search"),
    query: z.string().trim().min(2).max(40),
  }),
  z.object({
    action: z.enum(["preview", "redeem"]),
    token: z.string().regex(/^[a-f0-9]{24}\.[A-Za-z0-9_-]{43}$/),
  }),
  z.object({
    action: z.enum([
      "request",
      "accept",
      "reject",
      "cancel",
      "remove",
      "block",
      "unblock",
      "isFriend",
    ]),
    peerId: z.string().regex(/^[a-f0-9]{24}$/),
  }),
]);

const windows = new Map<string, { until: number; count: number }>();
function withinLimit(id: string) {
  const now = Date.now();
  const current = windows.get(id);
  if (current && now < current.until) return ++current.count <= 120;
  if (windows.size > 5000)
    for (const [key, value] of windows)
      if (value.until <= now) windows.delete(key);
  windows.set(id, { until: now + 60000, count: 1 });
  return true;
}

export async function POST(request: Request) {
  const json = (data: unknown, status = 200) =>
    NextResponse.json(data, {
      status,
      headers: { "Cache-Control": "private, no-store" },
    });
  const bearer =
    request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? "";
  const serviceKey = process.env.SIMULATOR_ADMIN_API_TOKEN;
  const signature = request.headers.get("x-social-signature") ?? "";
  if (
    !serviceKey ||
    !/^[a-f0-9]{64}$/.test(signature) ||
    !timingSafeEqual(
      Buffer.from(signature, "hex"),
      createHmac("sha256", serviceKey)
        .update("friends:v1:" + bearer)
        .digest(),
    )
  )
    return json({ error: "Acceso reservado al servidor del simulador." }, 403);
  const session = await verifySimulatorToken(bearer);
  if (!session) return json({ error: "Inicia sesión en el simulador." }, 401);
  const me = session.userId;
  if (!withinLimit(me))
    return json({ error: "Demasiadas solicitudes. Espera un minuto." }, 429);
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return json({ error: "Solicitud inválida." }, 400);
  const data = parsed.data;
  try {
    if (
      !(await prisma.user.findUnique({
        where: { id: me, status: "active" },
        select: { id: true },
      }))
    )
      return json({ error: "Cuenta no disponible." }, 403);
    switch (data.action) {
      case "list":
        return json(await listFriends(me));
      case "search":
        return json(await searchPlayers(me, data.query));
      case "isFriend":
        return json(await isFriend(me, data.peerId));
      case "seen":
        return json(await recordDisconnect(me));
      case "link":
      case "regenerate":
        return json(await personalLink(me, data.action === "regenerate"));
      case "preview":
        return json(await previewLink(me, data.token));
      case "redeem":
        return json(await mutateFriendship(me, data.action, data.token));
      default:
        return json(await mutateFriendship(me, data.action, data.peerId));
    }
  } catch (error) {
    if (error instanceof FriendshipError)
      return json({ error: error.message }, error.status);
    return json({ error: "No se pudo completar la solicitud de amigos." }, 500);
  }
}
