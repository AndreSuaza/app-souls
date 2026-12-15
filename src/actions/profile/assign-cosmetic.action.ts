"use server";

import { createHash } from "node:crypto";
import { z } from "zod";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { isPlayerRole } from "@/models/roles.models";

const objectId = z.string().regex(/^[a-f0-9]{24}$/i);
const assignment = z.object({ avatarId: objectId, userId: objectId });

export async function assignCosmeticAction(input: z.infer<typeof assignment>) {
  const session = await auth();
  if (!session?.user?.idd || session.user.role !== "admin") throw new Error("Se requiere una cuenta de administrador.");
  const { avatarId, userId } = assignment.parse(input);
  const where = { userId, avatarId };
  return prisma.$transaction(async (tx) => {
    const [player, cosmetic, owned] = await Promise.all([
      tx.user.findUnique({ where: { id: userId }, select: { role: true, status: true } }),
      tx.avatar.findUnique({ where: { id: avatarId }, select: { availability: true } }),
      tx.userAvatar.findFirst({ where: { ...where, unlocked: true }, select: { id: true } }),
    ]);
    const isSelf = userId === session.user.idd && player?.role === "admin";
    if (player?.status !== "active" || (!isPlayerRole(player.role) && !isSelf)) {
      throw new Error("Elige un jugador activo o tu propia cuenta activa.");
    }
    if (!cosmetic) throw new Error("El cosmético ya no existe.");
    if (!cosmetic.availability || cosmetic.availability === "PUBLIC" || owned) return { alreadyOwned: true };
    const data = { unlocked: true, source: "ADMIN" as const, note: `Asignado por ${session.user.idd}` };
    const locked = await tx.userAvatar.findFirst({ where, select: { id: true }, orderBy: { id: "asc" } });
    if (locked) {
      await tx.userAvatar.update({ where: { id: locked.id }, data, select: { id: true } });
    } else {
      // La misma asignación administrativa siempre usa el mismo identificador.
      const id = createHash("sha256").update(`admin-grant:${userId}:${avatarId}`).digest("hex").slice(0, 24);
      await tx.userAvatar.create({ data: { id, ...where, ...data }, select: { id: true } });
    }
    return { alreadyOwned: false };
  });
}
