import { NextResponse } from "next/server";
import { z } from "zod";
import { verifyCredentials } from "@/lib/credentials";
import {
  simulatorCorsHeaders,
  simulatorOptionsResponse,
} from "@/lib/simulator-cors";
import {
  createSimulatorToken,
  SIMULATOR_TOKEN_TTL_SECONDS,
} from "@/lib/simulator-token";
import { getAvatarUrl } from "@/utils/avatar-image";
import { requireSimulatorCreatorAccess, SimulatorCreatorAccessDeniedError } from "@/lib/simulator-access";

export const runtime = "nodejs";

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

const FAILURE_STATUS = {
  invalid: 401,
  inactive: 403,
  unverified: 403,
  "rate-limited": 429,
} as const;

export async function OPTIONS(request: Request) {
  return simulatorOptionsResponse(request, "POST, OPTIONS");
}

export async function POST(request: Request) {
  const headers = simulatorCorsHeaders(request.headers.get("origin"));
  const parsed = loginSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success)
    return NextResponse.json(
      { error: "Credenciales invalidas." },
      { status: 400, headers },
    );

  try {
    const result = await verifyCredentials(parsed.data, request.headers);
    if (!result.ok) {
      return NextResponse.json(
        { error: result.message },
        { status: FAILURE_STATUS[result.reason], headers },
      );
    }
    const { user } = result;

    try {
      await requireSimulatorCreatorAccess(request, user.id);
    } catch (error) {
      if (!(error instanceof SimulatorCreatorAccessDeniedError)) throw error;
      return NextResponse.json(
        { error: error.message },
        { status: 403, headers },
      );
    }

    const avatarUrl = getAvatarUrl(user.image);
    const token = await createSimulatorToken({
      userId: user.id,
      nickname: user.nickname,
      role: user.role,
      avatarUrl,
    });
    return NextResponse.json(
      {
        token,
        expiresIn: SIMULATOR_TOKEN_TTL_SECONDS,
        user: {
          avatarUrl,
          id: user.id,
          nickname: user.nickname,
          role: user.role,
        },
      },
      { headers },
    );
  } catch (error) {
    console.error("[simulator-auth-login]", error);
    return NextResponse.json(
      {
        error:
          "No se pudo conectar con la base de datos. Intenta de nuevo en unos minutos.",
      },
      { status: 503, headers },
    );
  }
}
