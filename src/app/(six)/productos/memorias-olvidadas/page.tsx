import { getDecksByIds, getProductUrl } from "@/actions";
import { notFound } from "next/navigation";
import { ProductPageView } from "@/components/productos/product-page/ProductPageView";
import { Metadata } from "next";

export const revalidate = 3600;


export const metadata: Metadata = {
  title: "Memorias Olvidadas | Souls In Xtinction TCG",
  description:
    "Memorias Olvidadas es una expansion de Souls In Xtinction TCG que abre el pasado prohibido del alma. Vampiros e Isiras chocan en una historia de sombras y esencia espiritual, con cartas estrategicas para coleccionistas y jugadores.",
  keywords: [
    "Souls In Xtinction",
    "Memorias Olvidadas",
    "expansion",
    "TCG",
    "cartas",
    "coleccion",
  ],
  alternates: {
    canonical: "https://soulsinxtinction.com/productos/memorias-olvidadas",
  },
  openGraph: {
    title: "Memorias Olvidadas | Souls In Xtinction TCG",
    description:
      "Memorias Olvidadas es una expansion de Souls In Xtinction TCG que abre el pasado prohibido del alma. Vampiros e Isiras chocan en una historia de sombras y esencia espiritual, con cartas estrategicas para coleccionistas y jugadores.",
    url: "https://soulsinxtinction.com/productos/memorias-olvidadas",
    siteName: "Memorias Olvidadas",
    images: [
      {
        url: "https://soulsinxtinction.com/product-pages/mo.webp",
        width: 500,
        height: 500,
        alt: "Memorias Olvidadas Souls In Xtinction TCG",
      },
    ],
    locale: "es_ES",
    type: "website",
  },
};

export default async function getProductBySlug() {
  const product = await getProductUrl("memorias-olvidadas");

  if (!product) {
    notFound();
  }

  const { mainDeck, sideDeck } = await getDecksByIds(product.deckCards ?? "");
  const decklist = [...mainDeck, ...sideDeck];

  return (
    <ProductPageView
      name={product.name}
      code={product.code}
      description={product.description}
      backgroundImage="/product-pages/mog.webp"
      imageAlt="Memorias Olvidadas Expansion Souls"
      decklist={decklist}
    />
  );
}


