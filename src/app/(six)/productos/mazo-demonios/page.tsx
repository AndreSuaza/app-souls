import { getDecksByIds, getProductUrl } from "@/actions";
import { notFound } from "next/navigation";
import { ProductPageView } from "@/components/productos/product-page/ProductPageView";
import { Metadata } from "next";

export const revalidate = 3600;


export const metadata: Metadata = {
  title: "Mazo Demonios - Arte de la Destrucción | Souls In Xtinction TCG",
  description:
    "El Mazo Arte de la Destrucción de Souls In Xtinction TCG está basado en el arquetipo de Demonios, criaturas caóticas que buscan acabar los duelos de manera rápida y letal. Estos pequeños diablillos se multiplican con facilidad, invocando más aliados a su juego de destrucción y asegurando la victoria en pocos turnos.",
  openGraph: {
    title: "Mazo Demonios - Arte de la Destrucción - TCG",
    description:
      "El Mazo Arte de la Destrucción de Souls In Xtinction TCG está basado en el arquetipo de Demonios, criaturas caóticas que buscan acabar los duelos de manera rápida y letal. Estos pequeños diablillos se multiplican con facilidad, invocando más aliados a su juego de destrucción y asegurando la victoria en pocos turnos.",
    url: "https://soulsinxtinction.com/productos/mazo-demonios",
    siteName: "Mazo Demonios Souls In Xtinction",
    images: [
      {
        url: "https://soulsinxtinction.com/product-pages/me1.webp",
        width: 500,
        height: 500,
        alt: "Mazo Demonios Souls In Xtinction TCG",
      },
    ],
    locale: "es_ES",
    type: "website",
  },
};

export default async function getProductBySlug() {
  const product = await getProductUrl("mazo-demonios");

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
      backgroundImage="/product-pages/me1bg.webp"
      imageAlt="Mazo Demonios Arte de la Destrucción"
      decklist={decklist}
    />
  );
}


