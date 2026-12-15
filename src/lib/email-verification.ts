import { nanoid } from "nanoid";
import { sendEmailVerification } from "@/lib/mail";
import { prisma } from "@/lib/prisma";
import {
  EMAIL_VERIFICATION_TOKEN_TTL_MS,
  VERIFICATION_TOKEN_RESEND_COOLDOWN_MS,
  getVerificationTokenIdentifier,
  getVerificationTokenIdentifiers,
  getVerificationTokenRetryAfterSeconds,
} from "@/lib/verification-token";

export type AuthEmailResult = {
  success: boolean;
  message?: string;
  retryAfterSeconds?: number;
};

export const RESEND_COOLDOWN_SECONDS = Math.ceil(
  VERIFICATION_TOKEN_RESEND_COOLDOWN_MS / 1000,
);

export async function createAndSendEmailVerificationToken(
  email: string,
): Promise<AuthEmailResult> {
  const identifiers = getVerificationTokenIdentifiers(
    email,
    "email-verification",
  );
  const now = new Date();

  // Limpia expirados y limita reenvios sin acumular tokens activos.
  await prisma.verificationToken.deleteMany({
    where: { expires: { lt: now } },
  });

  const activeToken = await prisma.verificationToken.findFirst({
    where: {
      identifier: { in: identifiers },
      expires: { gt: now },
    },
    select: { expires: true },
  });

  if (activeToken) {
    const retryAfterSeconds = getVerificationTokenRetryAfterSeconds(
      activeToken.expires,
      EMAIL_VERIFICATION_TOKEN_TTL_MS,
      now,
    );

    if (retryAfterSeconds > 0) {
      return { success: true, retryAfterSeconds };
    }
  }

  await prisma.verificationToken.deleteMany({
    where: { identifier: { in: identifiers } },
  });

  const token = nanoid();

  await prisma.verificationToken.create({
    data: {
      identifier: getVerificationTokenIdentifier(email, "email-verification"),
      token,
      expires: new Date(Date.now() + EMAIL_VERIFICATION_TOKEN_TTL_MS),
    },
  });

  const emailResult = await sendEmailVerification(email, token);
  if (!emailResult.success) {
    await prisma.verificationToken.deleteMany({ where: { token } });

    return {
      success: false,
      retryAfterSeconds: RESEND_COOLDOWN_SECONDS,
      message: emailResult.message
        ? `No se pudo enviar el correo de verificacion: ${emailResult.message}`
        : "No se pudo enviar el correo de verificacion. Intenta nuevamente.",
    };
  }

  return { success: true, retryAfterSeconds: RESEND_COOLDOWN_SECONDS };
}
