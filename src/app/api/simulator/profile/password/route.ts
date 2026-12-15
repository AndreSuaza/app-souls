import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { forgetAccountState } from "@/lib/account-session";
import { prisma } from "@/lib/prisma";
import { consumeRateLimit, rateLimitMessage } from "@/lib/rate-limit";
import { verifySimulatorToken } from "@/lib/simulator-token";
import { simulatorCorsHeaders, simulatorOptionsResponse } from "@/lib/simulator-cors";
import { ChangePasswordSchema } from "@/schemas";

export const runtime = "nodejs";
const getToken = (request: Request) => request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? "";
const json = (request: Request, body: unknown, status = 200) => NextResponse.json(body, { status, headers: { ...simulatorCorsHeaders(request.headers.get("origin")), "Cache-Control": "private, no-store" } });

export async function OPTIONS(request: Request) {
  return simulatorOptionsResponse(request, "POST, OPTIONS");
}

export async function POST(request: Request) {
  const session = await verifySimulatorToken(getToken(request));
  if (!session) return json(request, { error: "Token de simulador inválido." }, 401);
  const parsed = ChangePasswordSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return json(request, { error: parsed.error.issues[0]?.message ?? "Contraseña inválida." }, 400);
  const retryAfter = consumeRateLimit([{ key: `password-check:${session.userId}`, limit: 20, windowMs: 15 * 60 * 1000 }]);
  if (retryAfter > 0) return json(request, { error: rateLimitMessage(retryAfter) }, 429);
  const user = await prisma.user.findUnique({ where: { id: session.userId }, select: { password: true } });
  if (!user?.password) return json(request, { error: "Esta cuenta no tiene una contraseña local configurada." }, 400);
  if (!(await bcrypt.compare(parsed.data.currentPassword, user.password))) return json(request, { error: "La contraseña actual no es correcta." }, 400);
  if (await bcrypt.compare(parsed.data.newPassword, user.password)) return json(request, { error: "La nueva contraseña debe ser diferente a la actual." }, 400);
  await prisma.user.update({ where: { id: session.userId }, data: { password: await bcrypt.hash(parsed.data.newPassword, 10) }, select: { id: true } });
  forgetAccountState(session.userId);
  return json(request, { success: true });
}
