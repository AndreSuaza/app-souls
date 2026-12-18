"use client";

import Image from "next/image";
import { cardImageBlurDataURL } from "@/models/images.models";
import { Card } from "@/interfaces/cards.interface";
import { resolveCardImageUrl } from "@/utils/card-image";
import {
  IoAddCircleOutline,
  IoMedkitOutline,
  IoRemoveCircleOutline,
} from "react-icons/io5";

interface Props {
  card: Card;
  index: number;
  detailCard: (i: number) => void;
  addCard?: (c: Card) => void;
  addCardSidedeck?: (c: Card) => void;
  dropCard?: (c: Card) => void;
  showDeckActions?: boolean;
  count?: number;
  highlightLegendaryCount?: boolean;
  allowRestrictedTypes?: boolean;
}

export const CardItem = ({
  card,
  index,
  detailCard,
  addCard,
  addCardSidedeck,
  dropCard,
  showDeckActions = false,
  count,
  highlightLegendaryCount = false,
  allowRestrictedTypes = false,
}: Props) => {
  const openDetail = () => {
    detailCard(index);
  };

  const actionButtonClass =
    "flex h-8 w-8 items-center justify-center rounded-full bg-white text-six-vio shadow-six-soft ring-1 ring-six-night/15 transition hover:scale-110";
  const removeButtonClass =
    "flex h-8 w-8 items-center justify-center rounded-full bg-white text-amber-600 shadow-six-soft ring-1 ring-six-night/15 transition hover:scale-110";
  const countBadgeClass =
    "flex h-8 w-8 items-center justify-center rounded-full bg-six-night text-white text-sm font-extrabold shadow-six-soft ring-2 ring-white";
  const legendaryCountBadgeClass =
    "flex h-8 w-8 items-center justify-center rounded-full bg-six-yel text-six-night text-sm font-extrabold shadow-six-soft ring-2 ring-white";
  const shouldHighlightLegendary =
    highlightLegendaryCount && card.limit === "1";
  const legendaryBadgeValue =
    typeof count === "number" ? count : shouldHighlightLegendary ? 1 : null;
  const imageSrc = resolveCardImageUrl(card);
  const isTokenCard = card.types.some((type) => {
    const normalized = type.name
      .trim()
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");
    return normalized === "ficha" || normalized === "token";
  });

  return (
    <div
      key={card.id}
      className="flex flex-col transform-gpu transition-transform hover:-translate-y-2"
    >
      <div className="relative rounded-2xl bg-six-night/70 fade-in">
        <div className="content-visibility-auto overflow-hidden rounded-2xl">
          <button
            type="button"
            className="block w-full cursor-pointer"
            onClick={openDetail}
          >
            <div className="relative aspect-[500/718] w-full bg-[url('/howtoplay/mazo-principal.webp')] bg-cover bg-center">
              <Image
                src={imageSrc}
                alt={card.name}
                title={card.name}
                placeholder="blur"
                blurDataURL={cardImageBlurDataURL}
                fill
                sizes="(max-width: 640px) 50vw, (max-width: 1024px) 25vw, 200px"
                className="object-cover"
              />
            </div>
          </button>
        </div>
        {showDeckActions ? (
          <div className="absolute top-8 -right-2 z-[1] flex flex-col items-center gap-1">
            {legendaryBadgeValue !== null && (
              <div
                className={
                  shouldHighlightLegendary
                    ? legendaryCountBadgeClass
                    : countBadgeClass
                }
              >
                {legendaryBadgeValue}
              </div>
            )}
            {addCard && (
              <button
                type="button"
                className={actionButtonClass}
                title="Anadir carta"
                onClick={() => addCard(card)}
              >
                <IoAddCircleOutline className="h-5 w-5" />
              </button>
            )}
            {dropCard && (
              <button
                type="button"
                className={removeButtonClass}
                title="Quitar carta"
                onClick={() => dropCard(card)}
              >
                <IoRemoveCircleOutline className="h-5 w-5" />
              </button>
            )}
          </div>
        ) : (
          <div className="absolute top-16 -right-2 z-10 flex flex-col items-center gap-1">
            {legendaryBadgeValue !== null && shouldHighlightLegendary && (
              <div className={legendaryCountBadgeClass}>
                {legendaryBadgeValue}
              </div>
            )}
            {addCard &&
              (allowRestrictedTypes ||
                card.types.filter((type) => type.name === "Alma").length ===
                  0) && (
                <>
                  <button
                    type="button"
                    className={actionButtonClass}
                    title="Anadir carta"
                    onClick={() => addCard(card)}
                  >
                    <IoAddCircleOutline className="h-5 w-5" />
                  </button>
                  {addCardSidedeck && !isTokenCard && (
                    <button
                      type="button"
                      className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-sky-600 shadow-six-soft ring-1 ring-six-night/15 transition hover:scale-110"
                      title="Anadir carta mazo apoyo"
                      onClick={() => addCardSidedeck(card)}
                    >
                      <IoMedkitOutline className="h-5 w-5" />
                    </button>
                  )}
                </>
              )}
          </div>
        )}
      </div>
    </div>
  );
};
