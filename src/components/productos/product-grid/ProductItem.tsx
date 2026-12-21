import Image from "next/image";
import Link from "next/link";
import { IoCalendarOutline, IoLayersOutline } from "react-icons/io5";
import type { Product } from "@/interfaces/products.interface";
import { resolveProductImage } from "@/utils/product-image";

interface Props {
  product: Product;
  // La tarjeta destacada ocupa más espacio y muestra la descripción.
  featured?: boolean;
}

const formatPrice = (price?: number | null) =>
  typeof price === "number" && price > 0
    ? `$${price.toLocaleString("es-CO")}`
    : null;

export const ProductItem = ({
  product,
  featured = false,
}: Props) => {
  const imageUrl = resolveProductImage(product.ProductImage[0]?.url ?? null);
  const priceText = formatPrice(product.price);

  if (featured) {
    return (
      <Link
        href={`/productos/${product.url}`}
        title={`Ver producto ${product.name}`}
        className="group relative isolate grid h-full overflow-hidden rounded-2xl bg-gradient-to-br from-six-yel via-[#ff8a5c] to-six-pink text-six-night shadow-six-pop transition duration-300 hover:-translate-y-1.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-six-vio md:grid-cols-2"
      >
        <span
          aria-hidden="true"
          className="absolute -bottom-24 -left-10 -z-10 h-72 w-72 rounded-full bg-white opacity-40 blur-[70px]"
        />
        <span className="flex flex-col justify-end gap-3 p-6 md:p-8">
          <span className="w-fit -rotate-2 rounded-md bg-six-night px-2 py-1 font-label text-[11px] leading-none text-six-yel">
            Lo más nuevo
          </span>
          <span className="block text-4xl font-extrabold leading-[0.95] tracking-[-0.05em] md:text-5xl">
            {product.name}
          </span>
          {product.description ? (
            <span className="line-clamp-3 text-base text-six-night/80">
              {product.description}
            </span>
          ) : null}
          <span className="mt-1 flex flex-wrap items-center gap-2 font-label text-xs">
            {priceText ? (
              <span className="rounded-full bg-six-night px-3 py-1.5 text-sm font-bold text-six-yel">
                {priceText}
              </span>
            ) : null}
            <span className="inline-flex items-center gap-1.5 rounded-full bg-six-night/10 px-3 py-1.5">
              <IoCalendarOutline aria-hidden="true" />
              {product.releaseDate}
            </span>
            {product.numberCards > 0 ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-six-night/10 px-3 py-1.5">
                <IoLayersOutline aria-hidden="true" />
                {product.numberCards} cartas
              </span>
            ) : null}
          </span>
        </span>
        <span className="relative order-first m-3 block min-h-[240px] overflow-hidden rounded-2xl md:order-none md:min-h-[340px]">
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
      className="group flex h-full flex-col rounded-2xl bg-six-surface p-2.5 shadow-six-soft transition duration-300 hover:-translate-y-1.5 hover:shadow-six-pop focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-six-vio"
    >
      <span className="relative block">
        <span className="relative block aspect-square overflow-hidden rounded-xl bg-white">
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
        </span>
      </span>
      <span className="flex flex-1 flex-col gap-2 px-2 pb-2 pt-3">
        <span className="block text-xl font-extrabold leading-tight tracking-[-0.03em]">
          {product.name}
        </span>
        <span className="flex flex-wrap gap-x-3 gap-y-1 font-label text-[11px] text-six-mut">
          <span className="inline-flex items-center gap-1.5">
            <IoCalendarOutline aria-hidden="true" className="text-six-vio" />
            {product.releaseDate || "Sin fecha"}
          </span>
          {product.numberCards > 0 ? (
            <span className="inline-flex items-center gap-1.5">
              <IoLayersOutline aria-hidden="true" className="text-six-vio" />
              {product.numberCards} cartas
            </span>
          ) : null}
        </span>
        {priceText ? (
          <span className="mt-auto w-fit rounded-lg bg-six-yel px-3 py-1.5 font-label text-sm font-bold text-six-night">
            {priceText}
          </span>
        ) : null}
      </span>
    </Link>
  );
};
