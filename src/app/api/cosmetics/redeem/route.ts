import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { redeemCosmeticCodeForUser } from "@/actions/profile/cosmetic-codes.action";
import { simulatorCorsHeaders, simulatorOptionsResponse } from "@/lib/simulator-cors";
import { verifySimulatorToken } from "@/lib/simulator-token";

export const runtime = "nodejs";

const bearerToken = (request: Request) =>
  request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? "";

const resolveRequestUser = async (request: Request) => {
  const token = bearerToken(request);
  if (token) {
    const simulatorSession = await verifySimulatorToken(token);
    if (!simulatorSession) throw new Error("Token de simulador inválido.");
    return { userId: simulatorSession.userId, channel: "SIMULATOR" as const };
  }

  const session = await auth();
  if (!session?.user?.idd && !session?.user?.email) throw new Error("Debes iniciar sesión para canjear códigos.");
  const user = await prisma.user.findUnique({
    where: session.user.idd
      ? { id: session.user.idd }
      : { email: session.user.email ?? undefined },
    select: { id: true },
  });
  if (!user) throw new Error("No se pudo identificar el usuario.");
  return { userId: user.id, channel: "APP" as const };
};

export async function OPTIONS(request: Request) {
  return simulatorOptionsResponse(request, "POST, OPTIONS");
}

export async function POST(request: Request) {
  const headers = simulatorCorsHeaders(request.headers.get("origin"));
  try {
    const { userId, channel } = await resolveRequestUser(request);
    const body = await request.json();
    const result = await redeemCosmeticCodeForUser(userId, body, channel);
    return NextResponse.json(result, { headers });
  } catch (error) {
    const message = error instanceof Error ? error.message : "No se pudo canjear el código.";
    const status = message.includes("iniciar sesión") || message.includes("Token") ? 401 : 400;
    return NextResponse.json({ error: message }, { status, headers });
  }
}

