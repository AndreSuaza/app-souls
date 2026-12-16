"use server";

import { prisma } from "@/lib/prisma";
import type { Prisma } from "@prisma/client";
import { activeCardWhere } from "./card-status";
import { publicProductCardWhere } from "@/lib/product-visibility";
import { textContains, textEquals } from "@/utils/text-filter";

interface PaginationOptions {
  page?: number;
  take?: number;
  products?: string;
  rarities?: string;
  text?: string;
  order?: string;
}

export const getPaginatedPricesCards = async ({
  page = 1,
  take = 16,
  products,
  rarities,
  text,
  order,
}: PaginationOptions) => {
  if (isNaN(Number(page))) page = 1;
  if (page < 1) page = 1;

  try {
    const whereConstruction = () => {
      const where: Prisma.CardWhereInput = {};
      if (products) {
        where.product = {
          code: {
            in: products.split(",").map((item) => item.trim()),
          },
        };
      }
      if (rarities) {
        where.raritiesIds = {
          hasEvery: rarities.split(",").map((item) => item.trim()),
        };
      }
      if (text) {
        where.OR = [
          { effect: textContains(text) },
          { idd: textEquals(text) },
          { name: textContains(text) },
        ];
      }
      return { AND: [activeCardWhere(), publicProductCardWhere(), where] };
    };

    const resolvedOrder = order === "asc" || order === "desc" ? order : null;

    const cards = await prisma.card.findMany({
      take: take,
      skip: (page - 1) * take,
      include: {
        product: {
          select: {
            name: true,
            code: true,
            url: true,
          },
        },
        types: {
          select: {
            name: true,
          },
        },
        keywords: {
          select: {
            name: true,
          },
        },
        rarities: {
          select: {
            name: true,
          },
        },
        archetypes: {
          select: {
            name: true,
          },
        },
      },
      where: whereConstruction(),
      orderBy: resolvedOrder
        ? [{ price: resolvedOrder }, { id: "desc" }]
        : [
            {
              id: "desc",
            },
          ],
    });

    const totalCount = await prisma.card.count({
      where: whereConstruction(),
    });
    const totalPages = Math.ceil(totalCount / take);

    return {
      currentPage: page,
      totalPage: totalPages,
      totalCount,
      perPage: take,
      cards: cards,
    };
  } catch (error) {
    throw new Error(`No se pudo cargar las cartas ${error}`);
  }
};
