import { getDecksByIds, getProductUrl } from "@/actions";
import { notFound } from "next/navigation";
import { ProductPageView } from "@/components/productos/product-page/ProductPageView";
import { Metadata } from "next";

export const revalidate = 3600;


export const metadata: Metadata = {
  title: "Mazo Humanos - Depliegue de la Armada | Souls In Xtinction TCG",
  description:
    "El Mazo Despliegue de la Armada está basado en el arquetipo de los Humanos y el mas completo set de Armas para que tomes ventaja de tus oponentes, al usar mecánicas como equipar Armas y usar sus efectos instantáneos, también deberás saber administrar tus recursos para alzarte con la victoria.",
  openGraph: {
    title: "Mazo Humanos - Depliegue de la Armada - TCG",
    description:
      "El Mazo Despliegue de la Armada está basado en el arquetipo de los Humanos y el mas completo set de Armas para que tomes ventaja de tus oponentes, al usar mecánicas como equipar Armas y usar sus efectos instantáneos, también deberás saber administrar tus recursos para alzarte con la victoria.",
    url: "https://soulsinxtinction.com/productos/mazo-humanos",
    siteName: "Depliegue de la Armada Souls In Xtinction",
    images: [
      {
        url: "https://soulsinxtinction.com/product-pages/me4.webp",
        width: 500,
        height: 500,
        alt: "Mazo Depliegue de la Armada Souls In Xtinction TCG",
      },
    ],
    locale: "es_ES",
    type: "website",
  },
};

export default async function getProductBySlug() {
  const product = await getProductUrl("mazo-humanos");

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
      backgroundImage="/product-pages/me4bg.webp"
      imageAlt="Mazo Humanos Depliegue de la Armada"
      decklist={decklist}
    />
  );
}


