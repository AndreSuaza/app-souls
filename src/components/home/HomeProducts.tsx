import Image from "next/image";
import Link from "next/link";
import type { HomeProduct } from "@/actions/home/get-home-highlights.action";
import { SixSectionHeading } from "@/components/ui/six/SixSectionHeading";
import { resolveProductImage } from "@/utils/product-image";

interface Props {
  products: HomeProduct[];
}

export const HomeProducts = ({ products }: Props) => {
  if (products.length === 0) return null;

  return (
    <section>
      <SixSectionHeading
        title="Lo nuevo"
        linkLabel="Ver todos los productos"
        linkHref="/productos"
      />
      <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        {products.map((product) => {
          const imageUrl = resolveProductImage(product.image);

          return (
            <li key={product.id}>
              <Link
                href={`/productos/${product.url}`}
                title={`Ver producto ${product.name}`}
                className="group flex h-full flex-col rounded-2xl bg-six-surface p-2.5 shadow-six-soft transition duration-200 hover:-translate-y-1.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-six-vio"
              >
                <span className="relative block aspect-square overflow-hidden rounded-2xl bg-six-ink/5">
                  {imageUrl ? (
                    <Image
                      src={imageUrl}
                      alt={product.name}
                      title={product.name}
                      fill
                      sizes="(min-width: 1024px) 300px, 45vw"
                      className="object-cover transition-transform duration-700 group-hover:scale-110"
                      unoptimized
                    />
                  ) : null}
                </span>
                <span className="flex flex-1 flex-col items-start justify-between gap-2 px-1.5 pb-1 pt-3 sm:flex-row sm:items-end">
                  <span className="min-w-0">
                    <span className="block text-base font-bold leading-tight tracking-tight md:text-lg">
                      {product.name}
                    </span>
                    <span className="mt-1 block font-label text-[11px] text-six-mut">
                      {product.releaseDate}
                    </span>
                  </span>
                  {typeof product.price === "number" && product.price > 0 ? (
                    <span className="shrink-0 rounded-full bg-six-yel px-2.5 py-1 font-label text-xs font-bold text-six-night transition-transform duration-200 ease-[cubic-bezier(.3,1.6,.5,1)] group-hover:-rotate-6 group-hover:scale-110">
                      ${product.price.toLocaleString("es-CO")}
                    </span>
                  ) : null}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
};
