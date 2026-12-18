import { getDecksByIds, getProductUrl } from "@/actions";
import { notFound } from "next/navigation";
import { ProductPageView } from "@/components/productos/product-page/ProductPageView";
import { Metadata } from "next";

export const revalidate = 3600;


export const metadata: Metadata = {
  title: "Mazo Alíens - Protocolo K | Souls In Xtinction TCG",
  description:
    "El Mazo Amanecer Celestial está diseñado para los jugadores de Souls In Xtinction TCG que buscan el máximo poder del arquetipo Ángeles. Estas cartas poseen algunas de las habilidades y conjuros más poderosos del juego, permitiéndote tomar el control del campo de batalla con estrategias implacables.",
  openGraph: {
    title: "Mazo Alíens - Protocolo K: Raptar y Adaptar TCG",
    description:
      "Protocolo K: Raptar y Adaptar está basado en un experimento alienígena, su objetivo es crear seres híbridos superiores mediante manipulación genética y tecnología avanzada. El resultado: unidades implacables, frías y eficientes que representan una nueva era de evolución forzada.",
    url: "https://soulsinxtinction.com/productos/mazo-aliens",
    siteName: "Mazo Alíens Souls In Xtinction",
    images: [
      {
        url: "https://soulsinxtinction.com/product-pages/me5.webp",
        width: 500,
        height: 500,
        alt: "Mazo Alíens Souls In Xtinction TCG",
      },
    ],
    locale: "es_ES",
    type: "website",
  },
};

export default async function getProductBySlug() {
  const product = await getProductUrl("mazo-aliens");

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
      backgroundImage="/product-pages/me5bg.webp"
      imageAlt="Mazo Alíens Protocolo K: Raptar y Adaptar"
      decklist={decklist}
    />
  );
}


