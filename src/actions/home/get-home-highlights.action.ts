"use server";

import { prisma } from "@/lib/prisma";
import { publicProductWhere } from "@/lib/product-visibility";

export type HomeProduct = {
  id: string;
  name: string;
  url: string;
  price: number | null;
  releaseDate: string;
  image: string | null;
};

export type HomeHighlights = {
  products: HomeProduct[];
};

// Lecturas pequeñas y acotadas para el inicio: solo lo que se pinta.
// Si algo falla se devuelven listas vacías y la sección se oculta,
// para que la portada nunca dependa de estas consultas.
export const getHomeHighlightsAction = async (): Promise<HomeHighlights> => {
  try {
    const products = await prisma.product.findMany({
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
    });

    return {
      products: products.map((product) => ({
        id: product.id,
        name: product.name,
        url: product.url,
        price: product.price,
        releaseDate: product.releaseDate,
        image: product.ProductImage[0]?.url ?? null,
      })),
    };
  } catch {
    return { products: [] };
  }
};
