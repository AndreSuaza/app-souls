import { getPaginatedCards } from "@/actions/cards/cards-pagination";
import { getPropertiesCards } from "@/actions/cards/cards-properties";
import { SixPageHeader } from "@/components/ui/six/SixPageHeader";
import { CardFinder } from "@/components/cartas/card-finder/CardFinder";
import { Metadata } from "next";
import { firstSearchParams } from "@/utils/search-params";

export const metadata: Metadata = {
  title: "Cartas Souls In Xtinction TCG | Catalogo",
  description:
    "Explora el catalogo de cartas de Souls In Xtinction TCG. Filtra por arquetipos, rarezas, costos y tipos, y descubre cada carta con sus detalles para construir tu mazo ideal.",
  keywords: [
    "Souls In Xtinction",
    "cartas",
    "catalogo de cartas",
    "TCG",
    "arquetipos",
    "rareza",
    "mazos",
  ],
  alternates: {
    canonical: "https://soulsinxtinction.com/cartas",
  },
  openGraph: {
    title: "Cartas Souls In Xtinction TCG | Catalogo",
    description:
      "Explora el catalogo de cartas de Souls In Xtinction TCG. Filtra por arquetipos, rarezas, costos y tipos, y descubre cada carta con sus detalles para construir tu mazo ideal.",
    url: "https://soulsinxtinction.com/cartas",
    siteName: "Cartas - Souls In Xtinction TCG",
    images: [
      {
        url: "https://soulsinxtinction.com/souls-in-xtinction.webp",
        width: 800,
        height: 600,
        alt: "Souls In Xtinction TCG",
      },
    ],
    locale: "es_ES",
    type: "website",
  },
};

export const revalidate = 300;

interface Props {
  searchParams: Promise<{
    page?: string;
    text?: string;
    products?: string;
    types?: string;
    archetypes?: string;
    keywords?: string;
    costs?: string;
    forces?: string;
    defenses?: string;
    raritys?: string;
    rarities?: string;
    limit?: string;
  }>;
}

export default async function Cards({ searchParams }: Props) {
  const {
    text,
    products,
    types,
    archetypes,
    keywords,
    costs,
    forces,
    defenses,
    page,
    rarities,
    limit,
  } = firstSearchParams(await searchParams);
  const page2 = page ? parseInt(page) : 1;

  const propertiesCards = await getPropertiesCards();
  const { cards, totalPage, totalCount, perPage } = await getPaginatedCards({
    page: page2,
    text,
    products,
    types,
    archetypes,
    keywords,
    costs,
    forces,
    defenses,
    rarities,
    limit,
    includeExclusive: true,
  });

  return (
    <div className="bg-six-paper font-display text-six-ink">
      <SixPageHeader
        title="Biblioteca"
        wide
        tag={`${totalCount} cartas`}
        description="Busca por nombre, código o efecto y filtra por expansión, tipo, arquetipo y rareza."
      />
      <CardFinder
        cards={cards}
        propertiesCards={propertiesCards}
        totalPage={totalPage}
        totalCards={totalCount}
        perPage={perPage}
        useAdvancedFilters
        disableGridInitialAnimation
        disableGridAnimations
        includeExclusive={true}
      />
    </div>
  );
}
