import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { withAssetImageUrl } from "@/utils/asset-path";
import { simulatorCorsHeaders, simulatorOptionsResponse } from "@/lib/simulator-cors";
import { verifySimulatorToken } from "@/lib/simulator-token";

export const runtime = "nodejs";

const getToken = (request: Request) =>
  request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? "";

export async function OPTIONS(request: Request) {
  return simulatorOptionsResponse(request, "GET, OPTIONS");
}

export async function GET(request: Request) {
  const headers = simulatorCorsHeaders(request.headers.get("origin"));
  const session = verifySimulatorToken(getToken(request));
  if (!session) {
    return NextResponse.json({ error: "Token de simulador inválido." }, { status: 401, headers });
  }

  const cosmetics = await prisma.userAvatar.findMany({
    where: { userId: session.userId, unlocked: true },
    select: {
      createdAt: true,
      avatar: { select: { id: true, name: true, imageUrl: true, type: true, rarity: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json(
    {
      items: cosmetics.map(({ createdAt, avatar }) => ({
        ...withAssetImageUrl(avatar),
        unlockedAt: createdAt.toISOString(),
      })),
    },
    { headers },
  );
}

