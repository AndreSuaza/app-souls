"use server";

import bcrypt from "bcryptjs";
import { auth, signIn } from "@/auth";
import { forgetAccountState } from "@/lib/account-session";
import { prisma } from "@/lib/prisma";
import { consumeRateLimit, rateLimitMessage } from "@/lib/rate-limit";
import { ChangePasswordSchema } from "@/schemas";

type ChangePasswordInput = {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
};

// El cambio cierra todas las sesiones. Se abre una nueva aquí para que el
// usuario siga dentro en este dispositivo.
async function renewCurrentSession(email: string | null, password: string) {
  if (!email) return;
  try {
    await signIn("credentials", { email, password, redirect: false });
  } catch (error) {
    console.error("[change-password] No se pudo renovar la sesión", error);
  }
}

export async function changePassword(input: ChangePasswordInput) {
  const parsed = ChangePasswordSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      message:
        parsed.error.errors[0]?.message ??
        "No se pudo validar la contraseña.",
    };
  }

  const session = await auth();
  if (!session?.user?.idd) {
    return {
      success: false,
      message: "Debes iniciar sesión para continuar.",
    };
  }

  const retryAfter = consumeRateLimit([
    {
      key: `password-check:${session.user.idd}`,
      limit: 20,
      windowMs: 15 * 60 * 1000,
    },
  ]);
  if (retryAfter > 0) {
    return { success: false, message: rateLimitMessage(retryAfter) };
  }

  const user = await prisma.user.findUnique({
    where: { id: session.user.idd },
    select: { email: true, password: true },
  });

  if (!user?.password) {
    const hashed = await bcrypt.hash(parsed.data.newPassword, 10);
    await prisma.user.update({
      where: { id: session.user.idd },
      data: { password: hashed },
    });
    forgetAccountState(session.user.idd);
    await renewCurrentSession(user?.email ?? null, parsed.data.newPassword);
    return { success: true };
  }

  if (!parsed.data.currentPassword) {
    return {
      success: false,
      message: "Ingresa la contraseña actual para continuar.",
    };
  }

  // Revalida la contraseña actual para evitar bypass del flujo en dos pasos.
  const isValid = await bcrypt.compare(
    parsed.data.currentPassword,
    user.password,
  );

  if (!isValid) {
    return {
      success: false,
      message: "La contraseña actual no es correcta.",
    };
  }

  // Evita guardar la misma contraseña nuevamente para no generar un cambio falso.
  const isSamePassword = await bcrypt.compare(
    parsed.data.newPassword,
    user.password,
  );

  if (isSamePassword) {
    return {
      success: false,
      message: "La nueva contraseña debe ser diferente a la actual.",
    };
  }

  const hashed = await bcrypt.hash(parsed.data.newPassword, 10);

  await prisma.user.update({
    where: { id: session.user.idd },
    data: { password: hashed },
  });
  forgetAccountState(session.user.idd);
  await renewCurrentSession(user.email, parsed.data.newPassword);

  return { success: true };
}
