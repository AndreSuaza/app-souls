import { getPublicEventsAction } from "@/actions/events/get-public-events.action";
import { getHomeHighlightsAction } from "@/actions/home/get-home-highlights.action";
import { getPublicNewsAction } from "@/actions/news/get-public-news.action";
import { HomeAbout } from "@/components/home/HomeAbout";
import { HomeBattlePassSection } from "@/components/home/HomeBattlePassSection";
import { HomeCommunity } from "@/components/home/HomeCommunity";
import { HomeCreators } from "@/components/home/HomeCreators";
import { HomeEvents } from "@/components/home/HomeEvents";
import { HomeHero } from "@/components/home/HomeHero";
import { HomeNews } from "@/components/home/HomeNews";
import { HomeProducts } from "@/components/home/HomeProducts";
import { HomeQuickLinks } from "@/components/home/HomeQuickLinks";
import { HomeSimulator } from "@/components/home/HomeSimulator";
import { HomeSpotlightBar } from "@/components/home/HomeSpotlightBar";
import { SixReveal } from "@/components/ui/six/SixReveal";
import type { PublicNewsCard } from "@/interfaces";
import type { PublicEventListItem } from "@/interfaces/events.interface";
import { resolveProductImage } from "@/utils/product-image";
import { Metadata } from "next";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "Souls In Xtinction - El TCG Colombiano de Estrategia y Diversión",
  description:
    "Descubre Souls In Xtinction, el emocionante TCG colombiano que combina estrategia, unidades poderosas y un universo único. Construye tu mazo, desafía a tus amigos y demuestra tu dominio en este juego de cartas coleccionables lleno de acción y diversión",
  openGraph: {
    title: "Souls In Xtinction - El TCG Colombiano de Estrategia y Batalla",
    description:
      "Descubre Souls In Xtinction, el emocionante TCG colombiano que combina estrategia, unidades poderosas y un universo único. Construye tu mazo, desafía a tus amigos y demuestra tu dominio en este juego de cartas coleccionables lleno de acción y diversión",
    url: "https://soulsinxtinction.com",
    siteName: "Souls In Xtinction - TCG",
    images: [
      {
        url: "https://soulsinxtinction.com/souls-in-xtinction.webp",
        width: 800,
        height: 600,
        alt: "Boveda Souls In Xtinction TCG",
      },
    ],
    locale: "es_ES",
    type: "website",
  },
};

// Como máximo cuatro eventos que aún no terminan. Si la consulta falla,
// la sección se oculta en lugar de tumbar el inicio.
const getUpcomingEvents = async (): Promise<PublicEventListItem[]> => {
  try {
    const events = await getPublicEventsAction();
    const now = Date.now();
    return events
      .filter(
        (event) => new Date(event.endsAt ?? event.startsAt).getTime() >= now,
      )
      .slice(0, 4);
  } catch {
    return [];
  }
};

const sectionClassName =
  "mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-20";

export default async function Home() {
  const [news, highlights, events] = await Promise.all([
    getPublicNewsAction(),
    getHomeHighlightsAction(),
    getUpcomingEvents(),
  ]);
  const latestNews: PublicNewsCard[] = news.slice(0, 6).map((item) => ({
    id: item.id,
    slug: item.slug,
    title: item.title,
    shortSummary: item.shortSummary,
    featuredImage: item.cardImage,
    cardImage: item.cardImage,
    publishedAt: item.publishedAt,
    newCategoryId: item.newCategoryId,
    categoryName: item.categoryName,
  }));

  const firstProduct = highlights.products[0];
  const latestProduct = firstProduct
    ? { ...firstProduct, image: resolveProductImage(firstProduct.image) }
    : null;
  const nextEvent = events[0] ?? null;
  // Sin eventos próximos, la segunda tarjeta del hero muestra la última noticia.
  const lastNews = latestNews[0] ?? null;

  return (
    <div className="bg-six-paper pb-12 font-display text-six-ink lg:pb-20">
      <HomeHero>
        <HomeSpotlightBar
          product={
            latestProduct
              ? {
                  href: `/productos/${latestProduct.url}`,
                  title: latestProduct.name,
                  description: "El último producto de Souls In Xtinction.",
                  image: latestProduct.image,
                  badge: "Nuevo",
                }
              : null
          }
          second={
            nextEvent
              ? {
                  href: `/eventos/${nextEvent.slug}`,
                  title: nextEvent.title,
                  description:
                    nextEvent.subtitle ?? "El próximo evento del circuito.",
                  image: nextEvent.cardImage,
                }
              : lastNews
                ? {
                    href: `/noticias/${lastNews.slug}`,
                    title: lastNews.title,
                    description: lastNews.shortSummary ?? "La última noticia.",
                    image: lastNews.cardImage,
                  }
                : null
          }
        />
      </HomeHero>

      <div className={sectionClassName}>
        <HomeAbout />
      </div>

      {events.length > 0 && (
        <SixReveal className={`${sectionClassName} !pt-0`}>
          <HomeEvents events={events} />
        </SixReveal>
      )}

      {/* Sin sesión explica el pase; con sesión muestra el progreso. */}
      <HomeBattlePassSection />

      <div className="px-3 pt-6 sm:px-6 lg:px-8 lg:pt-8">
        <SixReveal className="mx-auto w-full max-w-[1400px]">
          <HomeSimulator />
        </SixReveal>
      </div>

      <SixReveal className={sectionClassName}>
        <HomeNews news={latestNews} />
      </SixReveal>

      <SixReveal className={`${sectionClassName} !pt-0`}>
        <HomeCommunity />
      </SixReveal>

      {/* Lo que no está en el guion del inicio queda al final. */}
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-16 px-4 sm:px-6 lg:gap-24 lg:px-8">
        <SixReveal>
          <HomeProducts products={highlights.products} />
        </SixReveal>
        <SixReveal className="rounded-2xl bg-six-ink/5 px-4 py-12 sm:px-8 lg:rounded-[3rem] lg:px-14 lg:py-16">
          <HomeCreators />
        </SixReveal>
        <HomeQuickLinks />
      </div>
    </div>
  );
}
