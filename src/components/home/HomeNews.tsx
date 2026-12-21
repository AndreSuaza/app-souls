import Link from "next/link";
import clsx from "clsx";
import { FallbackImage } from "@/components/ui/image/FallbackImage";
import { SixSectionHeading } from "@/components/ui/six/SixSectionHeading";
import type { PublicNewsCard } from "@/interfaces";
import { newsImageFallbacks } from "@/models/media-fallbacks.models";

interface Props {
  news: PublicNewsCard[];
}

const dateFormatter = new Intl.DateTimeFormat("es-CO", {
  day: "2-digit",
  month: "short",
  year: "numeric",
  timeZone: "America/Bogota",
});

export const HomeNews = ({ news }: Props) => {
  if (news.length === 0) return null;

  return (
    <section>
      <SixSectionHeading
        title="Noticias"
        linkLabel="Ver todas las noticias"
        linkHref="/noticias"
      />
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 lg:gap-4">
        {news.slice(0, 5).map((item, index) => {
          // La más reciente ocupa el doble para marcar jerarquía.
          const isLead = index === 0;

          return (
            <li
              key={item.id}
              className={clsx(isLead && "sm:col-span-2 lg:row-span-2")}
            >
              <Link
                href={`/noticias/${item.slug}`}
                title={item.title}
                className="group flex h-full flex-col overflow-hidden rounded-2xl bg-six-surface shadow-six-soft transition duration-200 hover:-translate-y-1.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-six-vio"
              >
                <span
                  className={clsx(
                    "relative block w-full overflow-hidden",
                    isLead ? "aspect-[16/10] lg:flex-1" : "aspect-[16/10]",
                  )}
                >
                  <FallbackImage
                    src={item.cardImage}
                    fallbackSrc={newsImageFallbacks.cards}
                    alt={item.title}
                    title={item.title}
                    fill
                    sizes={
                      isLead
                        ? "(min-width: 1024px) 50vw, 100vw"
                        : "(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw"
                    }
                    className="object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <span className="absolute left-3 top-3 rounded-md bg-six-yel px-2 py-1 font-label text-[11px] leading-none text-six-night">
                    {item.categoryName ?? "Noticias"}
                  </span>
                </span>
                <span className="block p-4">
                  {item.publishedAt ? (
                    <span className="block font-label text-[11px] text-six-mut">
                      {dateFormatter.format(new Date(item.publishedAt))}
                    </span>
                  ) : null}
                  <span
                    className={clsx(
                      "mt-1 font-bold leading-tight tracking-tight",
                      isLead ? "block text-2xl md:text-3xl" : "line-clamp-3 text-lg",
                    )}
                  >
                    {item.title}
                  </span>
                  {isLead && item.shortSummary ? (
                    <span className="mt-2 line-clamp-2 text-base text-six-mut">
                      {item.shortSummary}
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
