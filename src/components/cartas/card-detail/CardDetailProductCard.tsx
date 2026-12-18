"use client";

import Image from "next/image";
import Link from "next/link";
import { IoOpenOutline } from "react-icons/io5";
import { toProductImageUrl } from "@/utils/asset-path";

interface Product {
  code: string;
  name: string;
  show: boolean;
  url: string;
}

interface Props {
  product: Product;
}

export function CardDetailProductCard({ product }: Props) {
  // Normaliza el codigo del producto para usarlo en la ruta de R2.
  const productCode = product.code.trim().toLowerCase();
  const imageSrc = toProductImageUrl(`products/${productCode}.webp`);
  const content = (
    <div className="group flex items-center gap-3 rounded-2xl bg-six-ink/5 p-2 pr-4 transition hover:bg-six-ink/10">
      <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-six-paper">
        <Image
          width={320}
          height={200}
          src={imageSrc}
          alt={product.name}
          title={product.name}
          className="h-full w-full object-cover"
          blurDataURL="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNMTvt4EgAFcwKFsn71ygAAAABJRU5ErkJggg=="
          placeholder="blur"
          unoptimized
        />
      </div>
      <div className="flex flex-1 items-center justify-between gap-3">
        <div className="flex-1">
          <p className="text-sm font-bold text-six-ink">
            {product.name}
          </p>
          {product.show && (
            <p className="text-xs text-six-mut">
              Ver producto
            </p>
          )}
        </div>
        {product.show && (
          <IoOpenOutline
            title="Abrir en la tienda"
            className="h-5 w-5 text-six-mut transition-colors group-hover:text-six-mag"
          />
        )}
      </div>
    </div>
  );

  if (!product.show) {
    return <div className="block">{content}</div>;
  }

  return (
    <Link
      href={`/productos/${product.url}`}
      target="_blank"
      className="block"
      title={`Ver producto ${product.name}`}
    >
      {content}
    </Link>
  );
}
