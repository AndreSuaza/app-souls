"use server";

import { prisma } from "@/lib/prisma";
import { publicProductWhere } from "@/lib/product-visibility";

export const getProductUrl = async (url: string) => {
  // Las acciones reciben datos del navegador: TypeScript no garantiza el tipo.
  if (typeof url !== "string") return null;

  try {
    const product = await prisma.product.findFirst({
      include: {
        ProductImage: {
          select: {
            id: true,
            url: true,
            alt: true,
          },
        },
        deck: {
          select: {
            cards: true,
          },
        },
      },
      where: {
        AND: [
          { url },
          { OR: [{ status: "active" }, { status: { isSet: false } }] },
          publicProductWhere(),
        ],
      },
    });

    if (!product) return null;

    return {
      ...product,
      images: product.ProductImage.map((image) => image.url),
      deckCards: product.deck?.cards ?? "",
    };
  } catch (error) {
    throw new Error(`No se pudo cargar el producto  ${error}`);
  }
};
