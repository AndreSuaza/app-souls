import { getDecksByIds, getProductUrl } from "@/actions";
import { notFound } from "next/navigation";
import { ProductPageView } from "@/components/productos/product-page/ProductPageView";
import { Metadata } from "next";

export const revalidate = 3600;


export const metadata: Metadata = {
  title: "Ecos del Abismos | Souls In Xtinction TCG",
  description:
    "Ecos del Abismo es un producto exclusivo de Souls In Xtinction TCG que desata el poder oculto de las profundidades más oscuras. Este set especial introduce cartas coleccionables con habilidades únicas, ideales para potenciar tus estrategias.",
  openGraph: {
    title: "Ecos del Abismo | Souls In Xtinction TCG",
    description:
      "Ecos del Abismo es un producto exclusivo de Souls In Xtinction TCG que desata el poder oculto de las profundidades más oscuras. Este set especial introduce cartas coleccionables con habilidades únicas, ideales para potenciar tus estrategias.",
    url: "https://soulsinxtinction.com/productos/ecos-del-abismo",
    siteName: "Ecos del Abismos",
    images: [
      {
        url: "https://soulsinxtinction.com/product-pages/eda.webp",
        width: 500,
        height: 500,
        alt: "Ecos del Abismos Souls In Xtinction TCG",
      },
    ],
    locale: "es_ES",
    type: "website",
  },
};

export default async function getProductBySlug() {
  const product = await getProductUrl("ecos-del-Abismo");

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
      backgroundImage="/product-pages/edabg.webp"
      imageAlt="logo ecos del abismo"
      decklist={decklist}
    />
  );
}


