"use client";

import { ProductDeckCollection } from "@/components/productos/complete-collection/ProductDeckCollection";
import type { Decklist } from "@/interfaces";

interface ObsidianaCollectionSectionProps {
  decklist: Decklist[];
}

export function ObsidianaCollectionSection({
  decklist,
}: ObsidianaCollectionSectionProps) {
  return (
    <section
      id="obsidiana-y-tempestad-collection" className="mx-3 my-4 overflow-hidden rounded-[2rem] sm:mx-6 lg:mx-8 scroll-mt-24 bg-[#063a3a]/60 px-4 py-10 sm:p-12 md:px-14 md:py-20"
    >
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
  );
}
