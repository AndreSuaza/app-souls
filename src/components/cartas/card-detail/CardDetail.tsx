"use client";

import type { Archetype, Card, Keyword, Rarity, Type } from "@/interfaces";
import { getCardProductsByIddAction } from "@/actions";
import { useCardDetailStore } from "@/store";
import Image from "next/image";
import Link from "next/link";
import { cardImageBlurDataURL } from "@/models/images.models";
import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import {
  IoChevronBack,
  IoChevronForward,
  IoCloseOutline,
  IoArrowForwardOutline,
  IoEllipse,
} from "react-icons/io5";
import { CardDetailStatCard } from "./CardDetailStatCard";
import { CardDetailProductCard } from "./CardDetailProductCard";
import { TiltCard } from "@/components/ui/tilt/TiltCard";
import { resolveCardImageUrl } from "@/utils/card-image";

interface Props {
  cards: Card[];
  indexList: number;
  isOpen?: boolean;
  onClose?: () => void;
}

type Product = {
  code: string;
  name: string;
  show: boolean;
  url: string;
};

export const CardDetail = ({ cards, indexList, isOpen, onClose }: Props) => {
  const [deckList] = useState(cards);
  const [card, setCard] = useState(deckList[indexList]);
  const [indexCard, setIndexCard] = useState(indexList);
  const initialProduct = deckList[indexList]?.product;
  const [relatedProducts, setRelatedProducts] = useState<Product[]>(
    initialProduct ? [initialProduct] : [],
  );
  const [isMounted, setIsMounted] = useState(false);
  const isCardDetailOpen = useCardDetailStore(
    (state) => state.isCardDetailOpen,
  );
  const closeCardDetail = useCardDetailStore((state) => state.closeCardDetail);
  const isDetailOpen = typeof isOpen === "boolean" ? isOpen : isCardDetailOpen;
  const handleClose = onClose ?? closeCardDetail;

  useEffect(() => {
    if (!isDetailOpen) return;
    const previousOverflow = document.body.style.overflow;
    const previousPaddingRight = document.body.style.paddingRight;
    const scrollbarWidth =
      window.innerWidth - document.documentElement.clientWidth;
    // Bloquea el scroll del body mientras el modal esta abierto.
    document.body.style.overflow = "hidden";
    // Evita el salto visual al ocultar el scrollbar.
    if (scrollbarWidth > 0) {
      document.body.style.paddingRight = `${scrollbarWidth}px`;
    }
    return () => {
      document.body.style.overflow = previousOverflow;
      document.body.style.paddingRight = previousPaddingRight;
    };
  }, [isDetailOpen]);

  useEffect(() => {
    // Evita renderizar el portal antes de que exista document.
    setIsMounted(true);
    return () => setIsMounted(false);
  }, []);

  useEffect(() => {
    let isActive = true;

    const loadRelatedProducts = async () => {
      if (!card?.id) return;
      setRelatedProducts(card.product ? [card.product] : []);

      try {
        const { products } = await getCardProductsByIddAction({
          cardId: card.id,
        });
        if (!isActive) return;

        // Prioriza el producto actual y evita duplicados.
        const uniqueProducts = new Map<string, Product>();
        if (card.product) {
          uniqueProducts.set(card.product.code, card.product);
        }
        products.forEach((product) => {
          if (!uniqueProducts.has(product.code)) {
            uniqueProducts.set(product.code, product);
          }
        });

        setRelatedProducts(Array.from(uniqueProducts.values()));
      } catch {
        // Si falla, mantiene el producto actual para no vaciar la sección.
        if (!isActive) return;
        setRelatedProducts(card.product ? [card.product] : []);
      }
    };

    void loadRelatedProducts();

    return () => {
      isActive = false;
    };
  }, [card]);

  const forwardCard = () => {
    if (indexCard < deckList.length - 1) {
      setIndexCard(indexCard + 1);
      setCard(deckList[indexCard + 1]);
    } else {
      setIndexCard(0);
      setCard(deckList[0]);
    }
  };

  const backCard = () => {
    if (indexCard > 0) {
      setIndexCard(indexCard - 1);
      setCard(deckList[indexCard - 1]);
    } else {
      setIndexCard(deckList.length - 1);
      setCard(deckList[deckList.length - 1]);
    }
  };

  const typeText = useMemo(() => {
    if (!card?.types?.length) return "";
    return card.types.map((type: Type) => type.name).join(", ");
  }, [card]);

  const archetypeText = useMemo(() => {
    if (!card?.archetypes?.length) return "";
    return card.archetypes
      .map((archetype: Archetype) => archetype.name)
      .join(", ");
  }, [card]);

  const rarityText = useMemo(() => {
    if (!card?.rarities?.length) return "";
    return card.rarities.map((rarity: Rarity) => rarity.name).join(", ");
  }, [card]);

  const keywordsText = useMemo(() => {
    if (!card?.keywords?.length) return "";
    const keywordNames = card.keywords
      .map((keyword: Keyword) => keyword.name?.trim())
      .filter((name): name is string => !!name);
    if (keywordNames.length === 0) return "";
    return keywordNames.join(", ");
  }, [card]);

  const stats = useMemo(() => {
    const items = [
      { label: "Código", value: card.code },
      { label: "Tipo", value: typeText },
      {
        label: "Coste",
        value:
          card.cost === -1 ? (
            <IoEllipse
              className="h-4 w-4 text-six-ink"
              title="Coste especial"
            />
          ) : (
            card.cost
          ),
      },
      { label: "Fuerza", value: card.force },
      { label: "Defensa", value: card.defense },
      { label: "Arquetipo", value: archetypeText },
      { label: "Rareza", value: rarityText },
    ];

    // Evita mostrar etiquetas vacias para atributos que no existan en la carta.
    return items
      .map((item) => {
        if (item.value === null || item.value === undefined) {
          return { label: item.label, value: "" };
        }
        if (typeof item.value === "object") {
          return item;
        }
        if (typeof item.value === "number") {
          return { label: item.label, value: `${item.value}` };
        }
        return { label: item.label, value: item.value.toString().trim() };
      })
      .filter(
        (item) => typeof item.value !== "string" || item.value.length > 0,
      );
  }, [typeText, archetypeText, rarityText, card]);
  const bovedaHref = card?.slug ? `/boveda/${card.slug}` : "";
  const imageSrc = resolveCardImageUrl(card);

  if (!isDetailOpen || !isMounted) return null;

  const modalContent = (
    <div className="fixed inset-0 z-[100] flex items-center justify-center font-display">
      <div
        className="absolute inset-0 bg-six-night/70 backdrop-blur-sm fade-in"
        onClick={handleClose}
      />

      <div className="relative z-10 block h-full w-full overflow-y-auto bg-six-surface text-six-ink shadow-six-pop sm:mx-4 sm:h-auto sm:max-h-[92vh] sm:max-w-5xl sm:rounded-2xl lg:grid lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:overflow-hidden">
        <button
          type="button"
          aria-label="Cerrar detalle de carta"
          onClick={handleClose}
          className="absolute right-4 top-4 z-30 flex h-11 w-11 items-center justify-center rounded-full bg-six-ink text-six-paper transition hover:scale-110"
        >
          <IoCloseOutline className="h-6 w-6" />
        </button>

        {/* En móvil va en bloque: como rejilla de alto fijo, la fila de la imagen se encogía y la carta quedaba cortada. */}
        {/* Escenario de la carta: fondo oscuro para que el arte destaque en ambos temas. */}
        <div className="relative isolate flex items-center justify-center overflow-hidden bg-six-night px-14 py-8 lg:py-10">
          <div
            aria-hidden="true"
            className="absolute left-1/2 top-1/2 -z-10 h-[80%] w-[80%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-six-pulse opacity-50 blur-3xl"
          />
          <button
            type="button"
            aria-label="Carta anterior"
            onClick={backCard}
            className="absolute left-3 top-1/2 z-20 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white text-six-night shadow-six-soft transition hover:scale-110"
          >
            <IoChevronBack className="h-5 w-5" />
          </button>
          <button
            type="button"
            aria-label="Carta siguiente"
            onClick={forwardCard}
            className="absolute right-3 top-1/2 z-20 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white text-six-night shadow-six-soft transition hover:scale-110"
          >
            <IoChevronForward className="h-5 w-5" />
          </button>

          <div className="w-full max-w-[260px] sm:max-w-[300px] lg:max-w-[340px]">
            <TiltCard className="w-full">
              <div className="overflow-hidden rounded-2xl shadow-[0_30px_50px_rgba(0,0,0,0.5)]">
                <Image
                  src={imageSrc}
                  alt={card.name}
                  title={card.name}
                  placeholder="blur"
                  blurDataURL={cardImageBlurDataURL}
                  className="block w-full object-contain"
                  width={500}
                  height={718}
                />
              </div>
            </TiltCard>
          </div>
        </div>

        <div className="flex flex-col gap-5 p-5 sm:p-7 lg:max-h-[92vh] lg:overflow-y-auto">
          <div className="pr-12">
            <p className="font-label text-xs text-six-mag">
              {[typeText, card.code].filter(Boolean).join(" / ")}
            </p>
            <h1 className="mt-2 text-3xl font-extrabold leading-[0.95] tracking-[-0.05em] sm:text-4xl">
              {card.name}
            </h1>
          </div>

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {stats
              .filter((item) => item.label !== "Código" && item.label !== "Tipo")
              .map((item) => (
                <CardDetailStatCard
                  key={item.label}
                  label={item.label}
                  value={item.value}
                />
              ))}
          </div>

          <div className="rounded-2xl bg-six-ink/5 p-5">
            <p className="font-label text-xs text-six-mut">Efecto</p>
            <p className="mt-2 text-base leading-relaxed">
              {card.effect || "Sin efecto"}
            </p>
            {keywordsText && (
              <div className="mt-4 flex flex-wrap gap-2">
                {keywordsText.split(", ").map((keyword) => (
                  <span
                    key={keyword}
                    className="rounded-full bg-six-yel px-3 py-1 text-xs font-bold text-six-night"
                  >
                    {keyword}
                  </span>
                ))}
              </div>
            )}
          </div>

          {relatedProducts.length > 0 && (
            <div>
              <p className="mb-2 font-label text-xs text-six-mut">
                Dónde encontrarla
              </p>
              <div className="space-y-2">
                {relatedProducts.map((product) => (
                  <CardDetailProductCard key={product.code} product={product} />
                ))}
              </div>
            </div>
          )}

          {bovedaHref && (
            <Link
              href={bovedaHref}
              title="Ver en bóveda"
              className="group inline-flex h-12 items-center justify-center gap-2 self-start rounded-full bg-six-yel px-6 text-sm font-bold tracking-tight text-six-night shadow-six-btn transition duration-200 hover:-translate-y-0.5"
            >
              Ver precio en bóveda
              <IoArrowForwardOutline className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </Link>
          )}
        </div>
      </div>
    </div>
  );

  return createPortal(modalContent, document.body);
};
