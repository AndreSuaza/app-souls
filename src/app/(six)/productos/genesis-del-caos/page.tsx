import { getDecksByIds, getProductUrl } from "@/actions";
import { notFound } from "next/navigation";
import { ProductPageView } from "@/components/productos/product-page/ProductPageView";
import { Metadata } from "next";

export const revalidate = 3600;


export const metadata: Metadata = {
  title: "Génesis del Caos, nueva expansión | Souls In Xtinction TCG",
  description:
    "Génesis del Caos es la nueva expansión de Souls In Xtinction TCG, donde el equilibrio del mundo se tambalea y nuevas fuerzas emergen en la batalla. Esta edición introduce un poderoso soporte para Humanos, Ángeles y muchas otras facciones, permitiendo a los jugadores ampliar sus estrategias y dominar el juego.",
  openGraph: {
    title: "Génesis del Caos, nueva expansión - TCG",
    description:
      "Génesis del Caos es la nueva expansión de Souls In Xtinction TCG, donde el equilibrio del mundo se tambalea y nuevas fuerzas emergen en la batalla. Esta edición introduce un poderoso soporte para Humanos, Ángeles y muchas otras facciones, permitiendo a los jugadores ampliar sus estrategias y dominar el juego.",
    url: "https://soulsinxtinction.com/productos/genesis-del-caos",
    siteName: "Génesis del Caos",
    images: [
      {
        url: "https://soulsinxtinction.com/product-pages/gnc.webp",
        width: 500,
        height: 500,
        alt: "Génesis del Caos Souls In Xtinction TCG",
      },
    ],
    locale: "es_ES",
    type: "website",
  },
};

export default async function getProductBySlug() {
  const product = await getProductUrl("genesis-del-caos");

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
      backgroundImage="/product-pages/gncbg.webp"
      imageAlt="Génesis del Caos Expansión Souls"
      decklist={decklist}
    />
  );
}


