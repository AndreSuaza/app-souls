"use server";

import { prisma } from "@/lib/prisma";
import type { Prisma } from "@prisma/client";
import { auth } from "@/auth";
import { activeCardWhere } from "./card-status";
import { accessibleCardWhere } from "@/lib/card-access";
import { isObjectId } from "@/utils/object-id";
import { textContains, textEquals } from "@/utils/text-filter";

interface PaginationOptions {
  page?: number;
  take?: number;
  text?: string;
  products?: string;
  types?: string;
  archetypes?: string;
  keywords?: string;
  costs?: string;
  forces?: string;
  defenses?: string;
  rarities?: string;
  limit?: string;
  includeExclusive?: boolean;
}

// Los filtros llegan desde la URL: un ID inválido haría fallar toda la consulta.
const parseIdFilter = (value?: string) =>
  (value ?? "")
    .split(",")
    .map((item) => item.trim())
    .filter(isObjectId);

export const getPaginatedCards = async ({
  page = 1,
  take = 24,
  text,
  products,
  types,
  archetypes,
  keywords,
  costs,
  forces,
  defenses,
  rarities,
  limit,
  includeExclusive = false,
}: PaginationOptions) => {
  if (isNaN(Number(page))) page = 1;
  if (page < 1) page = 1;

  try {
    // La biblioteca muestra todas las variantes; el laboratorio filtra por la
    // sesión real para no confiar en un userId enviado desde el cliente.
    const viewerUserId = includeExclusive ? null : (await auth())?.user?.idd;
    const whereConstruction = () => {
      const where: Prisma.CardWhereInput = {};
      if (products) {
        where.product = {
          code: {
            in: products.split(",").map((item) => item.trim()),
          },
        };
      }
      const typesFilter = parseIdFilter(types);
      if (typesFilter.length > 0) {
        where.typeIds = { hasEvery: typesFilter };
      }
      const archetypesFilter = parseIdFilter(archetypes);
      if (archetypesFilter.length > 0) {
        where.archetypesIds = { hasEvery: archetypesFilter };
      }
      const keywordsFilter = parseIdFilter(keywords);
      if (keywordsFilter.length > 0) {
        where.keywordsIds = { hasEvery: keywordsFilter };
      }
      const costsFilter = (costs ?? "")
        .split(",")
        .map((item) => Number.parseInt(item.trim()))
        .filter(Number.isInteger);
      if (costsFilter.length > 0) {
        where.cost = { in: costsFilter };
      }
      if (forces) {
        where.force = { in: forces.split(",").map((item) => item.trim()) };
      }
      if (defenses) {
        where.defense = { in: defenses.split(",").map((item) => item.trim()) };
      }
      if (text) {
        where.OR = [
          { effect: textContains(text) },
          { idd: textEquals(text) },
          { name: textContains(text) },
        ];
      }
      const raritiesFilter = parseIdFilter(rarities);
      if (raritiesFilter.length > 0) {
        where.raritiesIds = { hasEvery: raritiesFilter };
      }
      if (limit) {
        where.limit = { in: limit.split(",").map((item) => item.trim()) };
      }
      return {
        AND: [
          activeCardWhere(),
          ...(includeExclusive ? [] : [accessibleCardWhere(viewerUserId)]),
          where,
        ],
      };
    };

    const cards = await prisma.card.findMany({
      take: take,
      skip: (page - 1) * take,
      include: {
        product: {
          select: {
            name: true,
            code: true,
            show: true,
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
      orderBy: [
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
      cards: cards.map((card) => ({
        ...card,
        price: card.price ?? null,
      })),
    };
  } catch (error) {
    throw new Error(`No se pudo cargar las cartas ${error}`);
  }
};
