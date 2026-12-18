import { getDecksByIds, getProductUrl } from "@/actions";
import { notFound } from "next/navigation";
import { ProductPageView } from "@/components/productos/product-page/ProductPageView";
import { Metadata } from "next";

export const revalidate = 3600;


export const metadata: Metadata = {
  title: "Mazo Angeles - Amanecer Celestial | Souls In Xtinction TCG",
  description:
    "El Mazo Amanecer Celestial está diseñado para los jugadores de Souls In Xtinction TCG que buscan el máximo poder del arquetipo Ángeles. Estas cartas poseen algunas de las habilidades y conjuros más poderosos del juego, permitiéndote tomar el control del campo de batalla con estrategias implacables.",
  openGraph: {
    title: "Mazo Angeles - Amanecer Celestial TCG",
    description:
      "El Mazo Amanecer Celestial está diseñado para los jugadores de Souls In Xtinction TCG que buscan el máximo poder del arquetipo Ángeles. Estas cartas poseen algunas de las habilidades y conjuros más poderosos del juego, permitiéndote tomar el control del campo de batalla con estrategias implacables.",
    url: "https://soulsinxtinction.com/productos/mazo-angeles",
    siteName: "Mazo Angeles Souls In Xtinction",
    images: [
      {
        url: "https://soulsinxtinction.com/product-pages/me2.webp",
        width: 500,
        height: 500,
        alt: "Mazo Angeles Souls In Xtinction TCG",
      },
    ],
    locale: "es_ES",
    type: "website",
  },
};

export default async function getProductBySlug() {
  const product = await getProductUrl("mazo-angeles");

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
      backgroundImage="/product-pages/me2bg.webp"
      imageAlt="Mazo Angeles Amanecer Celestial"
      decklist={decklist}
    />
  );
}


