"use client";

import Link from "next/link";
import clsx from "clsx";
import { IoArrowForward } from "react-icons/io5";
import type { PublicNewsCard } from "@/interfaces";
import { newsImageFallbacks } from "@/models/media-fallbacks.models";
import { FallbackImage } from "@/components/ui/image/FallbackImage";

type Props = {
  item: PublicNewsCard;
  className?: string;
};

const formatHeroDate = (value?: string | null) => {
  if (!value) return "";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return "";
  return new Intl.DateTimeFormat("es-CO", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  }).format(parsed);
};

// Noticia principal: la imagen ocupa toda la tarjeta y el texto va encima.
export const NewsHeroCard = ({ item, className }: Props) => {
  const categoryLabel = item.categoryName ?? "Sin categoría";
  const formattedDate = formatHeroDate(item.publishedAt);

  return (
    <Link
      href={`/noticias/${item.slug}`}
      title={item.title}
      className={clsx(
        "group relative isolate flex h-full min-h-[380px] w-full flex-col justify-end overflow-hidden rounded-2xl bg-six-night font-display text-white shadow-six-pop transition duration-300 hover:-translate-y-1.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-six-vio lg:min-h-[460px]",
        className,
      )}
    >
      <FallbackImage
        src={item.cardImage}
        fallbackSrc={newsImageFallbacks.cards}
        alt={item.title}
        title={item.title}
        fill
        priority
        sizes="(max-width: 1024px) 100vw, 66vw"
        className="-z-20 object-cover transition-transform duration-700 group-hover:scale-105"
      />
      <span
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-gradient-to-t from-six-night via-six-night/55 to-transparent"
      />

      <div className="flex flex-col gap-3 p-5 md:p-8">
        <span className="flex flex-wrap items-center gap-2.5">
          <span className="-rotate-2 rounded-md bg-six-yel px-2 py-1 font-label text-[11px] leading-none text-six-night">
            {categoryLabel}
          </span>
          <span className="font-label text-xs text-white/85">
            {formattedDate}
          </span>
        </span>
        <h2 className="line-clamp-3 max-w-3xl text-3xl font-extrabold leading-[1.02] tracking-[-0.04em] md:text-5xl">
          {item.title}
        </h2>
        <p className="line-clamp-2 max-w-2xl text-base text-white/85 md:text-lg">
          {item.shortSummary}
        </p>
        {/* Toda la tarjeta es el enlace; esto solo le da forma de botón. */}
        <span className="mt-1 inline-flex w-fit items-center gap-2.5 rounded-2xl bg-six-yel py-1.5 pl-1.5 pr-4 text-sm font-bold tracking-tight text-six-night shadow-six-btn transition-transform duration-200 group-hover:translate-x-1">
          <span className="grid h-7 w-7 place-items-center rounded-xl bg-six-night text-six-yel">
            <IoArrowForward aria-hidden="true" />
          </span>
          Leer más
        </span>
      </div>
    </Link>
  );
};
