"use server";

import { auth } from "@/auth";
import { canViewDeck } from "@/lib/deck-visibility";
import { prisma } from "@/lib/prisma";
import { isObjectId } from "@/utils/object-id";

export const getDeckById = async (id: string) => {
  if (!isObjectId(id)) return null;

  try {
    const deck = await prisma.deck.findFirst({
      include: {
        user: {
          select: {
            nickname: true,
            name: true,
            lastname: true,
            image: true,
          },
        },
        archetype: {
          select: {
            id: true,
            name: true,
          },
        },
        tournamentPlayers: {
          select: {
            userId: true,
          },
        },
      },
      where: {
        id: id,
      },
    });

    if (!deck) {
      return null;
    }

    let tournamentInfo: {
      id: string;
      status: string;
      storeId?: string | null;
      finishedAt?: string | null;
      typeTournamentName?: string | null;
    } | null = null;

    if (deck.tournamentId) {
      const tournament = await prisma.tournament.findUnique({
        where: { id: deck.tournamentId },
        select: {
          id: true,
          status: true,
          storeId: true,
          finishedAt: true,
          typeTournament: {
            select: { name: true },
          },
        },
      });

      if (tournament) {
        tournamentInfo = {
          id: tournament.id,
          status: tournament.status,
          storeId: tournament.storeId,
          finishedAt: tournament.finishedAt
            ? tournament.finishedAt.toISOString()
            : null,
          typeTournamentName: tournament.typeTournament?.name ?? null,
        };
      }
    }

    const result = { ...deck, tournament: tournamentInfo };
    // Se comprueba aquí y no en la página: la acción se puede llamar directamente.
    if (!canViewDeck(result, null)) {
      const session = await auth();
      if (!canViewDeck(result, session?.user)) return null;
    }

    return result;
  } catch (error) {
    throw new Error(`Error en la sesion ${error}`);
  }
};
