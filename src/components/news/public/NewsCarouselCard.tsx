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
  imageClassName?: string;
};

export const NewsCarouselCard = ({
  item,
  className,
  imageClassName,
}: Props) => {
  const categoryLabel = item.categoryName ?? "Sin categoría";
  const formattedDate = item.publishedAt
    ? new Intl.DateTimeFormat("es-CO", {
        day: "2-digit",
        month: "long",
        year: "numeric",
      }).format(new Date(item.publishedAt))
    : "";

  return (
    <Link
      href={`/noticias/${item.slug}`}
      title={item.title}
      className={clsx(
        "group flex h-full w-full flex-col overflow-hidden rounded-2xl bg-six-surface font-display text-six-ink shadow-six-soft transition duration-300 hover:-translate-y-1.5 hover:shadow-six-pop focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-six-vio",
        className,
      )}
    >
      <div
        className={clsx(
          "relative aspect-[16/10] w-full shrink-0 overflow-hidden",
          imageClassName,
        )}
      >
        <FallbackImage
          src={item.cardImage}
          fallbackSrc={newsImageFallbacks.cards}
          alt={item.title}
          title={item.title}
          fill
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
          className="object-cover transition-transform duration-700 group-hover:scale-105"
        />
        <span className="absolute left-3 top-3 rounded-md bg-six-yel px-2 py-1 font-label text-[11px] leading-none text-six-night">
          {categoryLabel}
        </span>
      </div>

      <div className="flex flex-1 flex-col gap-2 p-4">
        <span className="font-label text-[11px] text-six-mut">
          {formattedDate}
        </span>
        <h3 className="line-clamp-3 text-lg font-bold leading-tight tracking-tight">
          {item.title}
        </h3>
        <p className="line-clamp-2 text-sm text-six-mut">{item.shortSummary}</p>
        <span className="mt-auto inline-flex w-fit items-center gap-2 pt-2 text-sm font-bold tracking-tight text-six-mag">
          Leer más
          <IoArrowForward
            aria-hidden="true"
            className="transition-transform duration-200 group-hover:translate-x-1"
          />
        </span>
      </div>
    </Link>
  );
};
