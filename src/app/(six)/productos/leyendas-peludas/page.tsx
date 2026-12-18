import { getDecksByIds, getProductUrl } from "@/actions";
import { notFound } from "next/navigation";
import { ProductPageView } from "@/components/productos/product-page/ProductPageView";
import { Metadata } from "next";

export const revalidate = 3600;


export const metadata: Metadata = {
  title: "Producto Especial Leyendas Peludas | Souls In Xtinction TCG",
  description:
    'Nuevas cartas coleccionables de "Leyendas Peludas", emergen en tiempos de caos para proteger el equilibrio entre los mundos.',
  openGraph: {
    title: "Producto Especial Leyendas Peludas - TCG",
    description:
      'Nuevas cartas coleccionables de "Leyendas Peludas", emergen en tiempos de caos para proteger el equilibrio entre los mundos.',
    url: "https://soulsinxtinction.com/productos/leyendas-peludas",
    siteName: "Leyendas Peludas",
    images: [
      {
        url: "https://soulsinxtinction.com/product-pages/lp.webp",
        width: 500,
        height: 500,
        alt: "Leyendas Peludas Souls In Xtinction TCG",
      },
    ],
    locale: "es_ES",
    type: "website",
  },
};

export default async function getProductBySlug() {
  const product = await getProductUrl("leyendas-peludas");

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
      backgroundImage="/product-pages/lpbg.webp"
      imageAlt="Leyendas Peludas Producto Especial"
      decklist={decklist}
    />
  );
}


