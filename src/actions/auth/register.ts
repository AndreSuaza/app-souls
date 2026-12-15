"use server";

import {
  RESEND_COOLDOWN_SECONDS,
  createAndSendEmailVerificationToken,
  type AuthEmailResult,
} from "@/lib/email-verification";
import { prisma } from "@/lib/prisma";
import {
  consumeRateLimit,
  getClientIp,
  rateLimitMessage,
} from "@/lib/rate-limit";
import { createStarterDecksForUser } from "@/lib/starter-decks";
import { RegisterSchema } from "@/schemas";
import { getAvatarValue } from "@/utils/avatar-image";
import { normalizeEmail } from "@/utils/email";
import { validateNickname } from "@/utils/nickname";
import { getProfileBannerValue } from "@/utils/profile-banner";
import { Prisma } from "@prisma/client";
import bcrypt from "bcryptjs";
import { AuthError } from "next-auth";
import { headers } from "next/headers";
import { z } from "zod";

type FormInputs = {
  name: string;
  lastname: string;
  nickname: string;
  image: string;
  email: string;
  password: string;
  confirmPassword: string;
};

const emailSchema = z.string().trim().email("Correo no valido.");
const HOUR_MS = 60 * 60 * 1000;

// Límites altos por IP: en un evento muchos jugadores comparten la misma red.
async function getRetryAfter(action: string, limit: number) {
  const ip = getClientIp(await headers());
  return consumeRateLimit([
    { key: `${action}:${ip}`, limit, windowMs: HOUR_MS },
  ]);
}

function isUniqueConstraintError(error: unknown) {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2002"
  );
}

export async function userRegistration(
  formData: FormInputs,
): Promise<AuthEmailResult> {
  try {
    const parsed = RegisterSchema.safeParse(formData);
    if (!parsed.success) {
      return {
        success: false,
        message: parsed.error.errors[0]?.message ?? "Datos invalidos.",
      };
    }
    const normalizedData = parsed.data;

    const retryAfter = await getRetryAfter("register", 60);
    if (retryAfter > 0) {
      return { success: false, message: rateLimitMessage(retryAfter) };
    }

    const existsEmail = await prisma.user.findFirst({
      where: {
        email: {
          equals: normalizedData.email,
          mode: "insensitive",
        },
      },
    });

    if (existsEmail) {
      return {
        success: false,
        message: "Este correo electronico ya esta registrado.",
      };
    }

    if (normalizedData.password !== normalizedData.confirmPassword) {
      return { success: false, message: "Las contraseñas no coinciden." };
    }

    const normalizedNickname = normalizedData.nickname.trim().toLowerCase();
    const nicknameError = validateNickname(normalizedNickname);
    if (nicknameError) {
      return { success: false, message: nicknameError };
    }

    const existsNick = await prisma.user.findFirst({
      where: {
        nickname: {
          equals: normalizedNickname,
          mode: "insensitive",
        },
      },
      select: { id: true },
    });

    if (existsNick) {
      return {
        success: false,
        message: "Este nickname ya esta en uso.",
      };
    }

    const passwordHash = await bcrypt.hash(normalizedData.password, 10);

    const userdb = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          name: normalizedData.name,
          lastname: normalizedData.lastname,
          email: normalizedData.email,
          nickname: normalizedNickname,
          password: passwordHash,
          image: getAvatarValue(),
          bannerImage: getProfileBannerValue(),
        },
      });

      await createStarterDecksForUser(tx, user.id);
      return user;
    });

    if (userdb.email) {
      const emailResult = await createAndSendEmailVerificationToken(
        userdb.email,
      );

      if (!emailResult.success) {
        await prisma.$transaction(async (tx) => {
          await tx.deck.deleteMany({ where: { userId: userdb.id } });
          await tx.user.delete({ where: { id: userdb.id } });
        });
        return emailResult;
      }

      return emailResult;
    }

    return { success: true, retryAfterSeconds: RESEND_COOLDOWN_SECONDS };
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      return {
        success: false,
        message: "Este correo electronico o nickname ya esta en uso.",
      };
    }

    if (error instanceof AuthError) {
      return {
        success: false,
        message:
          error.cause?.err?.message ??
          "No se pudo completar el registro. Intenta nuevamente.",
      };
    }
    return {
      success: false,
      message: "No se pudo completar el registro. Intenta nuevamente.",
    };
  }
}

export async function resendEmailVerification(
  email: string,
): Promise<AuthEmailResult> {
  try {
    const parsedEmail = emailSchema.safeParse(email);
    if (!parsedEmail.success) {
      return { success: false, message: parsedEmail.error.errors[0]?.message };
    }

    const retryAfter = await getRetryAfter("resend-verification", 30);
    if (retryAfter > 0) {
      return { success: false, message: rateLimitMessage(retryAfter) };
    }

    const normalizedEmail = normalizeEmail(parsedEmail.data);
    const user = await prisma.user.findFirst({
      where: {
        email: {
          equals: normalizedEmail,
          mode: "insensitive",
        },
      },
      select: { email: true, emailVerified: true },
    });

    if (!user?.email || user.emailVerified) {
      return { success: true, retryAfterSeconds: RESEND_COOLDOWN_SECONDS };
    }

    return createAndSendEmailVerificationToken(user.email);
  } catch (error) {
    console.error("Error en resendEmailVerification:", error);
    return {
      success: false,
      message: "No se pudo reenviar el correo de verificacion.",
    };
  }
}
