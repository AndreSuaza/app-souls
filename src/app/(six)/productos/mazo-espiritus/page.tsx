import { getDecksByIds, getProductUrl } from "@/actions";
import { notFound } from "next/navigation";
import { ProductPageView } from "@/components/productos/product-page/ProductPageView";
import { Metadata } from "next";

export const revalidate = 3600;


export const metadata: Metadata = {
  title: "Mazo Espíritus - El Árbol de la Vida | Souls In Xtinction TCG",
  description:
    "El Mazo El Árbol de la Vida de Souls In Xtinction TCG está basado en el arquetipo de Espíritus, los enigmáticos guardianes del bosque encantado. Este mazo te permite desatar el poder de criaturas raras y mágicas, que protegen los secretos más antiguos con habilidades fenomenales.",
  openGraph: {
    title: "Mazo Espíritus - El Árbol de la Vida - TCG",
    description:
      "El Mazo El Árbol de la Vida de Souls In Xtinction TCG está basado en el arquetipo de Espíritus, los enigmáticos guardianes del bosque encantado. Este mazo te permite desatar el poder de criaturas raras y mágicas, que protegen los secretos más antiguos con habilidades fenomenales.",
    url: "https://soulsinxtinction.com/productos/mazo-espiritus",
    siteName: "El Árbol de la Vida Souls In Xtinction",
    images: [
      {
        url: "https://soulsinxtinction.com/product-pages/me3.webp",
        width: 500,
        height: 500,
        alt: "Mazo El Árbol de la Vida Souls In Xtinction TCG",
      },
    ],
    locale: "es_ES",
    type: "website",
  },
};

export default async function getProductBySlug() {
  const product = await getProductUrl("mazo-espiritus");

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
      backgroundImage="/product-pages/me3bg.webp"
      imageAlt="Mazo Espíritus El Árbol de la Vida"
      decklist={decklist}
    />
  );
}


