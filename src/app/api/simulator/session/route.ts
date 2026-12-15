import { NextResponse } from "next/server";
import { simulatorCorsHeaders, simulatorOptionsResponse } from "@/lib/simulator-cors";
import { verifySimulatorToken } from "@/lib/simulator-token";
import { requireSimulatorCreatorAccess, SimulatorCreatorAccessDeniedError } from "@/lib/simulator-access";

export const runtime = "nodejs";

export async function OPTIONS(request: Request) {
  return simulatorOptionsResponse(request, "GET, OPTIONS");
}

export async function GET(request: Request) {
  const headers = simulatorCorsHeaders(request.headers.get("origin"));
  const token = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? "";
  const session = await verifySimulatorToken(token);

  if (!session) return NextResponse.json({ error: "Token de simulador invalido." }, { status: 401, headers });

  try {
    await requireSimulatorCreatorAccess(request, session.userId);
  } catch (error) {
    if (!(error instanceof SimulatorCreatorAccessDeniedError)) throw error;
    return NextResponse.json(
      { error: error.message },
      { status: 403, headers },
    );
  }

  return NextResponse.json(
    {
      user: {
        avatarUrl: session.avatarUrl,
        id: session.userId,
        nickname: session.nickname,
        role: session.role,
      },
      expiresAt: session.expiresAt,
    },
    { headers },
  );
}
