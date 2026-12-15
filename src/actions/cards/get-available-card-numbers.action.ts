"use server";

import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { findAvailableCardNumbers } from "@/logic/card-numbering";
import {
  AvailableCardNumbersSchema,
  type AvailableCardNumbersInput,
} from "@/schemas/cards/card-numbering.schema";

export type AvailableCardNumbersResult =
  | { ok: true; numbers: string[] }
  | { ok: false; message: string };

export async function getAvailableCardNumbersAction(
  input: AvailableCardNumbersInput,
): Promise<AvailableCardNumbersResult> {
  const session = await auth();
  if (!session?.user?.idd || session.user.role !== "admin") {
    return { ok: false, message: "No tienes permisos para administrar cartas." };
  }

  const parsed = AvailableCardNumbersSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: parsed.error.issues[0].message };
  }

  // Incluye cartas inactivas: su numeración también está ocupada.
  const cards = await prisma.card.findMany({ select: { idd: true } });
  const { numbers, largestBlock } = findAvailableCardNumbers(
    cards.map((card) => card.idd),
    parsed.data.quantity,
  );

  if (numbers.length === 0) {
    return {
      ok: false,
      message: `No hay ${parsed.data.quantity} números consecutivos libres. El bloque más grande disponible es de ${largestBlock}.`,
    };
  }

  return { ok: true, numbers };
}
