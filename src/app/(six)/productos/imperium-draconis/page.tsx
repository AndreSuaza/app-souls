import { getDecksByIds, getProductUrl } from "@/actions";
import { notFound } from "next/navigation";
import { ProductPageView } from "@/components/productos/product-page/ProductPageView";
import { Metadata } from "next";

export const revalidate = 3600;


export const metadata: Metadata = {
  title: "Imperium Draconis - expansión | Souls In Xtinction TCG",
  description:
    "Imperium Draconis es la nueva expansión del TCG colombiano Souls In Xtinction, y marca el inicio de una era donde el fuego, la corrupción y la lealtad se entrelazan.",
  openGraph: {
    title: "Imperium Draconis, expansión souls in xtinction- TCG",
    description:
      "Imperium Draconis es la nueva expansión del TCG colombiano Souls In Xtinction, y marca el inicio de una era donde el fuego, la corrupción y la lealtad se entrelazan.",
    url: "https://soulsinxtinction.com/productos/imperium-draconis",
    siteName: "Imperium Draconis",
    images: [
      {
        url: "https://soulsinxtinction.com/product-pages/imd.webp",
        width: 500,
        height: 500,
        alt: "Imperium Draconis Souls In Xtinction TCG",
      },
    ],
    locale: "es_ES",
    type: "website",
  },
};

export default async function getProductBySlug() {
  const product = await getProductUrl("imperium-draconis");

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
      backgroundImage="/product-pages/imdbg.webp"
      imageAlt="Imperio Draconis Caja"
      decklist={decklist}
    />
  );
}


