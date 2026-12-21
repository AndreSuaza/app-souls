"use server";

import { prisma } from "@/lib/prisma";

type PublicTournamentStatus = "pending" | "in_progress";

// La página pública solo anuncia lo que se puede jugar: torneos en curso
// o programados, de cualquier nivel.
export const getPublicTournaments = async () => {
  try {
    const tournaments = await prisma.tournament.findMany({
      where: { status: { in: ["in_progress", "pending"] } },
      select: {
        id: true,
        title: true,
        date: true,
        status: true,
        storeId: true,
      },
      orderBy: { date: "asc" },
    });

    const storeIds = Array.from(
      new Set(tournaments.map((tournament) => tournament.storeId)),
    );
    const stores = storeIds.length
      ? await prisma.store.findMany({
          where: { id: { in: storeIds } },
          select: { id: true, name: true },
        })
      : [];
    const storeNames = new Map(stores.map((store) => [store.id, store.name]));

    return {
      tournaments: tournaments.map((tournament) => ({
        ...tournament,
        status: tournament.status as PublicTournamentStatus,
        storeName: storeNames.get(tournament.storeId) ?? null,
      })),
    };
  } catch (error) {
    throw new Error(`No se pudo cargar los torneos ${error}`);
  }
};
