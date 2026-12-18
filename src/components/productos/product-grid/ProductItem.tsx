import Image from "next/image";
import Link from "next/link";
import clsx from "clsx";
import type { Product } from "@/interfaces/products.interface";
import { resolveProductImage } from "@/utils/product-image";

interface Props {
  product: Product;
  // Posición en la lista: decide el color del fondo de la imagen.
  index?: number;
  // La tarjeta destacada ocupa más espacio y muestra la descripción.
  featured?: boolean;
}

// Las fotos de producto traen fondo gris propio. Un velo de color en modo
// multiplicar lo tiñe sin tapar la caja, y al alternarlo la cuadrícula
// deja de ser una pared uniforme.
const tintClassNames = [
  "from-six-vio/45 to-six-pink/35",
  "from-six-grn/50 to-six-vio/30",
  "from-six-yel/60 to-six-pink/35",
  "from-six-pink/45 to-six-yel/45",
];

const formatPrice = (price?: number | null) =>
  typeof price === "number" && price > 0
    ? `$${price.toLocaleString("es-CO")}`
    : null;

export const ProductItem = ({
  product,
  index = 0,
  featured = false,
}: Props) => {
  const imageUrl = resolveProductImage(product.ProductImage[0]?.url ?? null);
  const priceText = formatPrice(product.price);

  if (featured) {
    return (
      <Link
        href={`/productos/${product.url}`}
        title={`Ver producto ${product.name}`}
        className="group relative isolate grid h-full overflow-hidden rounded-[2rem] bg-six-pulse text-white shadow-six-pop transition duration-300 hover:-translate-y-1.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-six-ink md:grid-cols-2"
      >
        <span
          aria-hidden="true"
          className="absolute -left-16 -top-16 -z-10 h-64 w-64 rounded-full bg-six-night opacity-60 blur-[50px]"
        />
        <span className="flex flex-col justify-end gap-3 p-6 md:p-8">
          <span className="w-fit -rotate-2 rounded-md bg-six-yel px-2 py-1 font-label text-[11px] leading-none text-six-night">
            Lo más nuevo
          </span>
          <span className="block text-4xl font-extrabold leading-[0.95] tracking-[-0.05em] md:text-5xl">
            {product.name}
          </span>
          {product.description ? (
            <span className="line-clamp-3 text-base text-white/85">
              {product.description}
            </span>
          ) : null}
          <span className="mt-1 flex flex-wrap items-center gap-2 font-label text-xs">
            {priceText ? (
              <span className="rounded-full bg-six-yel px-3 py-1.5 text-sm font-bold text-six-night">
                {priceText}
              </span>
            ) : null}
            <span className="rounded-full bg-six-night/40 px-3 py-1.5">
              {product.releaseDate}
            </span>
            {product.numberCards > 0 ? (
              <span className="rounded-full bg-six-night/40 px-3 py-1.5">
                {product.numberCards} cartas
              </span>
            ) : null}
          </span>
        </span>
        <span className="relative order-first m-3 block min-h-[240px] overflow-hidden rounded-[1.5rem] md:order-none md:min-h-[340px]">
          {imageUrl ? (
            <Image
              src={imageUrl}
              alt={product.name}
              title={product.name}
              fill
              priority
              sizes="(min-width: 768px) 40vw, 90vw"
              className="object-cover transition-transform duration-700 group-hover:scale-105"
              unoptimized
            />
          ) : null}
        </span>
      </Link>
    );
  }

  return (
    <Link
      href={`/productos/${product.url}`}
      title={`Ver producto ${product.name}`}
      className="group flex h-full flex-col rounded-[1.75rem] bg-six-surface p-2.5 shadow-six-soft transition duration-300 hover:-translate-y-1.5 hover:shadow-six-pop focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-six-vio"
    >
      <span className="relative block">
        <span className="relative block aspect-square overflow-hidden rounded-[1.25rem] bg-six-ink/5">
          {imageUrl ? (
            <Image
              src={imageUrl}
              alt={product.name}
              title={product.name}
              fill
              sizes="(min-width: 1280px) 300px, (min-width: 768px) 30vw, (min-width: 640px) 45vw, 90vw"
              className="object-cover transition-transform duration-700 group-hover:scale-110"
              unoptimized
            />
          ) : (
            <span className="absolute inset-0 grid place-items-center font-label text-xs text-six-mut">
              Sin imagen
            </span>
          )}
          <span
            aria-hidden="true"
            className={clsx(
              "absolute inset-0 bg-gradient-to-br mix-blend-multiply transition-opacity duration-500 group-hover:opacity-40",
              tintClassNames[index % tintClassNames.length],
            )}
          />
        </span>
        {priceText ? (
          <span className="absolute -bottom-3 right-3 rotate-3 rounded-full bg-six-yel px-3 py-1.5 font-label text-sm font-bold text-six-night shadow-six-btn transition-transform duration-200 ease-[cubic-bezier(.3,1.6,.5,1)] group-hover:-rotate-6 group-hover:scale-110">
            {priceText}
          </span>
        ) : null}
      </span>
      <span className="flex flex-1 flex-col gap-2 px-2 pb-2 pt-5">
        <span className="block text-xl font-extrabold leading-tight tracking-[-0.03em]">
          {product.name}
        </span>
        <span className="mt-auto flex flex-wrap gap-1.5 font-label text-[11px] text-six-mut">
          <span className="rounded-full bg-six-ink/5 px-2.5 py-1">
            {product.releaseDate || "Sin fecha"}
          </span>
          {product.numberCards > 0 ? (
            <span className="rounded-full bg-six-ink/5 px-2.5 py-1">
              {product.numberCards} cartas
            </span>
          ) : null}
        </span>
      </span>
    </Link>
  );
};
