import { getDecksByIds, getProductUrl } from "@/actions";
import { notFound } from "next/navigation";
import { ProductPageView } from "@/components/productos/product-page/ProductPageView";
import { Metadata } from "next";

export const revalidate = 3600;


export const metadata: Metadata = {
  title: "Mazo de Demostracíon 2.0 | Souls In Xtinction TCG",
  description:
    "El Mazo de Demostración **Alma Renacida** de Souls In Xtinction TCG es la puerta de entrada perfecta para nuevos jugadores y una herramienta esencial para quienes buscan perfeccionar su estrategia.",
  openGraph: {
    title: "Mazo de Demostracíon 2.0 - TCG",
    description:
      "El Mazo de Demostración **Alma Renacida** de Souls In Xtinction TCG es la puerta de entrada perfecta para nuevos jugadores y una herramienta esencial para quienes buscan perfeccionar su estrategia.",
    url: "https://soulsinxtinction.com/productos/mazo-demostracion-2",
    siteName: "Mazo de Demostracíon 2.0",
    images: [
      {
        url: "https://soulsinxtinction.com/product-pages/md2.webp",
        width: 500,
        height: 500,
        alt: "El Mazo de Demostración Souls In Xtinction TCG",
      },
    ],
    locale: "es_ES",
    type: "website",
  },
};

export default async function getProductBySlug() {
  const product = await getProductUrl("mazo-demostracion-2");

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
      backgroundImage="/product-pages/md2bg.webp"
      imageAlt="logo mazo demostracíon 2.0"
      decklist={decklist}
    />
  );
}


