"use server";

import { prisma } from "@/lib/prisma";
import { publicProductWhere } from "@/lib/product-visibility";
import { PLAYER_ROLES } from "@/models/roles.models";

export type HomeProduct = {
  id: string;
  name: string;
  url: string;
  price: number | null;
  releaseDate: string;
  image: string | null;
};

export type HomeTournament = {
  id: string;
  title: string;
  date: string;
  status: "pending" | "in_progress" | "finished";
  storeName: string | null;
};

export type HomePlayer = {
  id: string;
  nickname: string;
  image: string | null;
  eloPoints: number;
};

export type HomeHighlights = {
  products: HomeProduct[];
  tournaments: HomeTournament[];
  topPlayers: HomePlayer[];
};

// Lecturas pequeñas y acotadas para el inicio: solo lo que se pinta.
// Si algo falla se devuelven listas vacías y la sección se oculta,
// para que la portada nunca dependa de estas consultas.
export const getHomeHighlightsAction = async (): Promise<HomeHighlights> => {
  try {
    const [products, tournaments, topPlayers] = await Promise.all([
      prisma.product.findMany({
        where: {
          AND: [
            { show: true },
            { OR: [{ status: "active" }, { status: { isSet: false } }] },
            publicProductWhere(),
          ],
        },
        orderBy: { createDate: "desc" },
        take: 4,
        select: {
          id: true,
          name: true,
          url: true,
          price: true,
          releaseDate: true,
          ProductImage: { select: { url: true }, take: 1 },
        },
      }),
      prisma.tournament.findMany({
        where: { status: { in: ["in_progress", "pending", "finished"] } },
        orderBy: { date: "desc" },
        take: 4,
        select: {
          id: true,
          title: true,
          date: true,
          status: true,
          storeId: true,
        },
      }),
      prisma.user.findMany({
        where: { role: { in: PLAYER_ROLES } },
        orderBy: { eloPoints: "desc" },
        take: 5,
        select: { id: true, nickname: true, image: true, eloPoints: true },
      }),
    ]);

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
      products: products.map((product) => ({
        id: product.id,
        name: product.name,
        url: product.url,
        price: product.price,
        releaseDate: product.releaseDate,
        image: product.ProductImage[0]?.url ?? null,
      })),
      tournaments: tournaments.map((tournament) => ({
        id: tournament.id,
        title: tournament.title,
        date: tournament.date.toISOString(),
        status: tournament.status as HomeTournament["status"],
        storeName: storeNames.get(tournament.storeId) ?? null,
      })),
      topPlayers: topPlayers
        .filter((player) => Boolean(player.nickname))
        .map((player) => ({
          id: player.id,
          nickname: player.nickname as string,
          image: player.image ?? null,
          eloPoints: player.eloPoints ?? 0,
        })),
    };
  } catch {
    return { products: [], tournaments: [], topPlayers: [] };
  }
};
