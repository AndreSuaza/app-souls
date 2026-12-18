import { getPublicNewsAction } from "@/actions/news/get-public-news.action";
import { getPublicNewsCategoriesAction } from "@/actions/news/get-public-news-categories.action";
import type { PublicNewsCard, PublicNewsListItem } from "@/interfaces";
import { NewsCarouselCard } from "@/components/news/public/NewsCarouselCard";
import { NewsHeroCard } from "@/components/news/public/NewsHeroCard";
import { SixPageHeader } from "@/components/ui/six/SixPageHeader";
import { PublicNewsExplorer } from "@/components/news/public/PublicNewsExplorer";
import { Metadata } from "next";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "Noticias de Souls In Xtinction TCG",
  description:
    "Descubre las últimas noticias, lanzamientos y novedades de Souls In Xtinction TCG. Mantente al día con anuncios oficiales, eventos y actualizaciones del juego.",
  openGraph: {
    title: "Noticias de Souls In Xtinction TCG",
    description:
      "Descubre las últimas noticias, lanzamientos y novedades de Souls In Xtinction TCG. Mantente al día con anuncios oficiales, eventos y actualizaciones del juego.",
    url: "https://soulsinxtinction.com/noticias",
    siteName: "Souls In Xtinction - Noticias",
    images: [
      {
        url: "https://soulsinxtinction.com/souls-in-xtinction.webp",
        width: 800,
        height: 600,
        alt: "Noticias de Souls In Xtinction TCG",
      },
    ],
    locale: "es_ES",
    type: "website",
  },
};

const mapToPublicCard = (item: PublicNewsListItem): PublicNewsCard => ({
  id: item.id,
  slug: item.slug,
  title: item.title,
  shortSummary: item.shortSummary,
  featuredImage: item.cardImage,
  cardImage: item.cardImage,
  publishedAt: item.publishedAt,
  newCategoryId: item.newCategoryId,
  categoryName: item.categoryName,
});

export default async function NoticiasPage() {
  const [news, categories] = await Promise.all([
    getPublicNewsAction(),
    getPublicNewsCategoriesAction(),
  ]);

  const sortedNews = [...news].sort((a, b) => {
    const dateA = new Date(a.publishedAt ?? a.createdAt).getTime();
    const dateB = new Date(b.publishedAt ?? b.createdAt).getTime();
    return dateB - dateA;
  });

  const heroMain = sortedNews[0] ?? null;
  // Prioriza Lanzamientos > Actualizaciones > Spoilers para la tarjeta secundaria.
  const priorityCategories = ["LANZAMIENTOS", "ACTUALIZACIONES", "SPOILERS"];
  const heroSecondary =
    priorityCategories
      .map((category) =>
        sortedNews.find(
          (item) =>
            (item.categoryName ?? "").toUpperCase() === category &&
            item.id !== heroMain?.id,
        ),
      )
      .find(Boolean) ??
    sortedNews.find((item) => item.id !== heroMain?.id) ??
    null;

  return (
    <div className="bg-six-paper font-display text-six-ink">
      <SixPageHeader
        title="Noticias"
        tag={`${news.length} publicadas`}
        description="Anuncios, lanzamientos, reglas e historias del universo de Souls In Xtinction."
      />
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-14 px-4 py-10 sm:px-6 lg:gap-20 lg:px-8 lg:py-14">
        {heroMain && (
          <section
            aria-label="Destacadas"
            className="grid gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]"
          >
            <NewsHeroCard item={mapToPublicCard(heroMain)} />
            {heroSecondary && (
              <NewsCarouselCard item={mapToPublicCard(heroSecondary)} />
            )}
          </section>
        )}

        <PublicNewsExplorer news={news} categories={categories} />
      </div>
    </div>
  );
}
