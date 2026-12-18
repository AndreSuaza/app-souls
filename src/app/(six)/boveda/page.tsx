import { getPaginatedPricesCards } from "@/actions/cards/cards-prices-pagination";
import { getPropertiesCards } from "@/actions/cards/cards-properties";
import { SixPageHeader } from "@/components/ui/six/SixPageHeader";
import { CardFinderPrices } from "@/components/finders/CardFinderPrices";
import { Pagination } from "@/components/ui/pagination/pagination";
import { PaginationStats } from "@/components/ui/pagination/PaginationStats";
import { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { cardImageBlurDataURL } from "@/models/images.models";
import { resolveCardImageUrl } from "@/utils/card-image";
import { firstSearchParams } from "@/utils/search-params";

export const revalidate = 300;

interface Props {
  searchParams: Promise<{
    page?: string;
    products?: string;
    rarities?: string;
    text?: string;
    order?: string;
  }>;
}

export const metadata: Metadata = {
  title: "Boveda - Precios de cartas Souls In Xtinction TCG",
  description:
    "Consulta una referencia de los precios actualizados de las cartas coleccionables de Souls In Xtinction TCG en un solo lugar. Encuentra el valor de cada carta, desde las más comunes hasta las más raras y codiciadas.",
  keywords: [
    "Boveda",
    "precios de cartas",
    "Souls In Xtinction",
    "cartas",
    "TCG",
    "rareza",
    "catalogo",
  ],
  alternates: {
    canonical: "https://soulsinxtinction.com/boveda",
  },
  robots: {
    index: false,
    follow: true,
  },
  openGraph: {
    title: "Boveda - Precios de cartas Souls In Xtinction TCG",
    description:
      "Consulta una referencia de los precios actualizados de las cartas coleccionables de Souls In Xtinction TCG en un solo lugar. Encuentra el valor de cada carta, desde las más comunes hasta las más raras y codiciadas.",
    url: "https://soulsinxtinction.com/boveda",
    siteName: "Boveda - Souls In Xtinction",
    images: [
      {
        url: "https://soulsinxtinction.com/boveda.webp",
        width: 800,
        height: 600,
        alt: "Boveda Souls In Xtinction TCG",
      },
    ],
    locale: "es_ES",
    type: "website",
  },
};

export default async function BovedaPage({ searchParams }: Props) {
  const { products, page, rarities, text, order } = firstSearchParams(await searchParams);
  const page2 = page ? parseInt(page) : 1;

  const propertiesCards = await getPropertiesCards();
  const { cards, totalPage, totalCount, perPage, currentPage } =
    await getPaginatedPricesCards({
      page: page2,
      products,
      rarities,
      text,
      order,
    });

  const resolvedTotal = totalCount ?? cards.length;
  const resolvedPerPage = perPage ?? 16;
  const resolvedPage = currentPage ?? page2;
  const start =
    resolvedTotal === 0 ? 0 : (resolvedPage - 1) * resolvedPerPage + 1;
  const end = Math.min(resolvedPage * resolvedPerPage, resolvedTotal);
  const statsRangeText = `${start}-${end} de ${resolvedTotal}`;
  const priceFormatter = new Intl.NumberFormat("es-CO");

  return (
    <div className="space-y-4 bg-six-paper pb-10 font-display text-six-ink">
      <SixPageHeader
        title="Bóveda"
        tag={`${resolvedTotal} cartas con precio de referencia`}
        description="Consulta cuánto vale cada carta y compara por expansión o rareza."
      />
      <div className="mx-auto w-full max-w-7xl px-4 pt-2 sm:px-6 lg:px-8">
        <CardFinderPrices propertiesCards={propertiesCards} />
      </div>

      <Pagination totalPages={totalPage}>
        <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-end pb-3">
            <PaginationStats rangeText={statsRangeText} entityLabel="cartas" />
          </div>

          <ul className="grid grid-cols-2 gap-3 pb-10 sm:gap-4 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {cards.map((card) => {
              const rarityText = card.rarities
                .map((rarity) => rarity.name)
                .join(", ");
              const imageSrc = resolveCardImageUrl(card);

              return (
                <li key={card.id}>
                  <Link
                    href={`/boveda/${card.slug}`}
                    title={`Ver detalles de ${card.name}`}
                    className="group flex h-full flex-col rounded-3xl bg-six-surface p-2.5 shadow-six-soft transition duration-200 hover:-translate-y-1.5 hover:shadow-six-pop focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-six-vio"
                  >
                    <span className="relative block">
                      <Image
                        src={imageSrc}
                        alt={card.name}
                        title={card.name}
                        placeholder="blur"
                        blurDataURL={cardImageBlurDataURL}
                        className="h-auto w-full rounded-2xl"
                        width={500}
                        height={718}
                        sizes="(min-width: 1280px) 20vw, (min-width: 1024px) 25vw, (min-width: 768px) 33vw, 50vw"
                      />
                      {rarityText && (
                        <span className="absolute -bottom-2 left-2 -rotate-2 rounded-md bg-six-yel px-2 py-1 font-label text-[11px] leading-none text-six-night shadow-six-soft">
                          {rarityText}
                        </span>
                      )}
                    </span>
                    <span className="flex flex-1 flex-col px-1.5 pb-1.5 pt-4">
                      <span className="line-clamp-2 text-base font-extrabold leading-tight tracking-[-0.03em] text-six-ink">
                        {card.name}
                      </span>
                      <span className="mt-1 truncate font-label text-[11px] text-six-mut">
                        {card.code}-{card.idd}
                      </span>
                      <span className="truncate text-xs text-six-mut">
                        {card.product.name}
                      </span>
                      <span className="mt-auto flex items-baseline justify-between gap-2 pt-3">
                        <span className="font-label text-[11px] text-six-mut">
                          Precio
                        </span>
                        {card.price != null ? (
                          <span className="whitespace-nowrap text-xl font-extrabold tracking-[-0.04em] text-six-ink">
                            ${priceFormatter.format(card.price)}
                          </span>
                        ) : (
                          <span className="whitespace-nowrap text-sm font-semibold text-six-mut">
                            Sin precio
                          </span>
                        )}
                      </span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      </Pagination>
    </div>
  );
}
