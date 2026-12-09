import type { Prisma } from "@prisma/client";

/**
 * Productos antiguos no tienen `visibility`; se consideran públicos para no
 * romper cartas existentes. Solo el estado HIDDEN bloquea la exposición.
 */
export const publicProductWhere = (): Prisma.ProductWhereInput => ({
  OR: [
    { visibility: "PUBLIC" },
    { visibility: { isSet: false } },
    { visibility: null },
  ],
});

export const publicProductCardWhere = (): Prisma.CardWhereInput => ({
  product: publicProductWhere(),
});
