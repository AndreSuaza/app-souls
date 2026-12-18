"use client";

import { ProductDeckCollection } from "@/components/productos/complete-collection/ProductDeckCollection";
import type { Decklist } from "@/interfaces";

interface Props {
  decklist: Decklist[];
}

export function PikingosCollectionSection({ decklist }: Props) {
  return (
    <>
      {/* Referencia modo light: bg-white/10 y titulo text-slate-900 */}
      <section className="mx-3 my-4 overflow-hidden rounded-[2rem] sm:mx-6 lg:mx-8 bg-purple-950/40 px-4 py-10 sm:p-12 md:py-20 md:px-14 backdrop-blur-sm">
        <div className="mx-auto w-full space-y-6">
          <div className="px-2">
          <h2 className="text-4xl font-extrabold leading-none tracking-[-0.05em] text-white md:text-5xl">
            La colección completa
          </h2>
          <p className="mt-2 text-base text-white/70">
            Toca una carta para verla en detalle.
          </p>
        </div>

          <ProductDeckCollection decklist={decklist} className="rounded-2xl" />
        </div>
      </section>
    </>
  );
}
