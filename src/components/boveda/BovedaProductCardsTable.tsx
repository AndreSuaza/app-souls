"use client";

import Image from "next/image";
import { cardImageBlurDataURL } from "@/models/images.models";
import Link from "next/link";
import { resolveCardImageUrl } from "@/utils/card-image";
import { IoChevronForwardOutline } from "react-icons/io5";

interface ProductCard {
  id: string;
  idd: string;
  code: string;
  name: string;
  slug: string;
  imageUrl: string | null;
  price: number | null;
  rarities: { name: string }[];
}

interface Props {
  cards: ProductCard[];
}

export function BovedaProductCardsTable({ cards }: Props) {
  const priceFormatter = new Intl.NumberFormat("es-CO");

  return (
    <div className="space-y-3">
      {cards.map((card) => {
        const rarityText = card.rarities
          .map((rarity) => rarity.name)
          .join(", ");
        const priceText =
          card.price != null
            ? `$${priceFormatter.format(card.price)}`
            : "Sin precio";
        const imageSrc = resolveCardImageUrl(card);

        return (
          <Link
            key={card.id}
            href={`/boveda/${card.slug}`}
            title={`Ver detalles de ${card.name}`}
            className="group grid grid-cols-[minmax(0,1fr)_auto] gap-4 rounded-2xl border border-six-ink/10 bg-six-surface p-4 shadow-six-soft transition hover:border-six-vio/40 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)] sm:items-center"
          >
            <div className="flex items-center gap-4">
              <div className="h-20 w-14 overflow-hidden rounded-2xl border border-six-ink/10">
                <Image
                  src={imageSrc}
                  alt={card.name}
                  title={card.name}
                  placeholder="blur"
                  blurDataURL={cardImageBlurDataURL}
                  width={200}
                  height={280}
                  className="h-full w-full object-cover"
                />
              </div>
              <div>
                <p className="text-sm font-semibold text-six-ink">
                  {card.name}
                </p>
                <p className="text-xs text-six-mut">
                  {card.code}-{card.idd}
                </p>
                {rarityText && (
                  <p className="text-xs text-six-mut">
                    {rarityText}
                  </p>
                )}
              </div>
            </div>

            <div className="flex flex-col justify-center text-right sm:text-center">
              <p className="text-xs text-six-mut">
                Precio
              </p>
              <p className="text-base font-bold text-six-mag">
                {priceText}
              </p>
            </div>

            <div className="col-span-2 flex justify-end sm:col-span-1 sm:justify-end">
              <span className="inline-flex items-center gap-2 text-sm font-semibold text-six-ink transition group-hover:text-six-mag">
                Ver
                <IoChevronForwardOutline className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </span>
            </div>
          </Link>
        );
      })}
    </div>
  );
}
