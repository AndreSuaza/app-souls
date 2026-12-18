import type { Product } from "@/interfaces/products.interface";
import { ProductItem } from "./ProductItem";

interface Props {
  products: Product[];
}

export const ProductGrid = ({ products }: Props) => {
  const visibleProducts = products.filter((product) => product.show);

  if (visibleProducts.length === 0) {
    return (
      <p className="mx-auto max-w-7xl px-4 py-16 text-center text-six-mut sm:px-6 lg:px-8">
        Todavía no hay productos publicados. Vuelve pronto.
      </p>
    );
  }

  return (
    <section className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
      <ul className="grid grid-cols-1 gap-x-5 gap-y-7 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {visibleProducts.map((product, index) => (
          <li
            key={product.id}
            // El más reciente abre la lista en grande.
            className={
              index === 0 ? "sm:col-span-2 lg:col-span-3 xl:col-span-2" : ""
            }
          >
            <ProductItem
              product={product}
              index={index}
              featured={index === 0}
            />
          </li>
        ))}
      </ul>
    </section>
  );
};
