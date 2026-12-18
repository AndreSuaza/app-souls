import { getDecksByIds, getProductUrl } from "@/actions";
import { notFound } from "next/navigation";
import { ProductPageView } from "@/components/productos/product-page/ProductPageView";
import { Metadata } from "next";

export const revalidate = 3600;


export const metadata: Metadata = {
  title: "Mazo De Demostración - Primer Estallido | Souls In Xtinction TCG",
  description:
    "El Mazo de Demostración - Primer Estallido es la puerta de entrada perfecta al emocionante mundo de Souls In Xtinction TCG. Este mazo contiene una selección de cartas coleccionables que representan todos los tipos, mecánicas y la mayoría de los arquetipos de la primera temporada, ofreciéndote una experiencia completa desde el primer duelo.",
  openGraph: {
    title: "Mazo De Demostración - Primer Estallido - TCG",
    description:
      "El Mazo de Demostración - Primer Estallido es la puerta de entrada ideal a Souls In Xtinction TCG. Incluye cartas de todos los tipos, mecánicas y arquetipos clave de la primera temporada para vivir duelos completos desde el inicio.",
    url: "https://soulsinxtinction.com/productos/mazo-demostracion",
    siteName: "Mazo De Demostración Souls In Xtinction",
    images: [
      {
        url: "https://soulsinxtinction.com/product-pages/md1.webp",
        width: 500,
        height: 500,
        alt: "Mazo De Demostración Souls In Xtinction TCG",
      },
    ],
    locale: "es_ES",
    type: "website",
  },
};

export default async function getProductBySlug() {
  const product = await getProductUrl("mazo-demostracion");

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
      backgroundImage="/product-pages/md1bg.webp"
      imageAlt="Mazo De Demostración Primer Estallido"
      decklist={decklist}
    />
  );
}


