import bcrypt from "bcryptjs";
import { createAndSendEmailVerificationToken } from "@/lib/email-verification";
import { prisma } from "@/lib/prisma";
import {
  consumeRateLimit,
  getClientIp,
  rateLimitMessage,
  refundRateLimit,
} from "@/lib/rate-limit";
import { normalizeEmail } from "@/utils/email";
import { textEquals } from "@/utils/text-filter";

const WINDOW_MS = 15 * 60 * 1000;
const INVALID_MESSAGE = "Correo o contraseña incorrectos.";

// Hash de un valor aleatorio descartado. Se compara cuando el correo no existe
// para que la respuesta tarde lo mismo y no revele qué cuentas hay.
const UNUSED_HASH = "$2b$10$2GFa66KkcfYUVrRcpPRje.CNQIKTtCqz/Lor7JPvW51qHkSAbVd2i";

type CredentialsFailure = {
  ok: false;
  reason: "invalid" | "inactive" | "unverified" | "rate-limited";
  message: string;
};

const fail = (
  reason: CredentialsFailure["reason"],
  message: string,
): CredentialsFailure => ({ ok: false, reason, message });

// Comprobación única de correo y contraseña para la web y el simulador.
export async function verifyCredentials(
  input: { email: unknown; password: unknown },
  headers: Headers,
) {
  if (
    typeof input.email !== "string" ||
    typeof input.password !== "string" ||
    !input.email.trim() ||
    !input.password
  ) {
    return fail("invalid", INVALID_MESSAGE);
  }

  const email = normalizeEmail(input.email);
  const ip = getClientIp(headers);
  const rules = [
    { key: `login:${email}:${ip}`, limit: 10, windowMs: WINDOW_MS },
    { key: `login-email:${email}`, limit: 50, windowMs: WINDOW_MS },
    // Alto a propósito: en una tienda muchos jugadores comparten la misma IP.
    { key: `login-ip:${ip}`, limit: 100, windowMs: WINDOW_MS },
  ];
  const retryAfter = consumeRateLimit(rules);
  if (retryAfter > 0) return fail("rate-limited", rateLimitMessage(retryAfter));

  const user = await prisma.user.findFirst({
    where: { email: textEquals(email) },
  });
  const isValid = await bcrypt.compare(
    input.password,
    user?.password || UNUSED_HASH,
  );
  if (!user?.password || !user.email || !isValid) {
    return fail("invalid", INVALID_MESSAGE);
  }
  refundRateLimit(rules);

  // Desde aquí la contraseña es correcta: ya se puede explicar el motivo.
  if (user.status !== "active") {
    return fail("inactive", "Tu cuenta está inactiva. Contacta con soporte.");
  }

  if (!user.emailVerified) {
    const sent = await createAndSendEmailVerificationToken(user.email);
    return fail(
      "unverified",
      sent.success
        ? "Te enviamos un correo para verificar tu cuenta. Ábrelo y luego inicia sesión."
        : (sent.message ??
            "No se pudo enviar el correo de verificación. Intenta nuevamente."),
    );
  }

  return { ok: true as const, user };
}
