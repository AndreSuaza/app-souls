import { getDecksByIds, getProductUrl } from "@/actions";
import { notFound } from "next/navigation";
import { ProductPageView } from "@/components/productos/product-page/ProductPageView";
import { Metadata } from "next";

export const revalidate = 3600;


export const metadata: Metadata = {
  title: "Reinos de Luthiria, nueva expansión - TCG",
  description:
    "Reinos de Luthiria es la nueva expansión de Souls In Xtinction, Una nueva era se abre paso… Los reinos se alzan en poder, criaturas ancestrales despiertan y la guerra por el destino del mundo comienza. ¿Estás listo para conquistar Luthiria y forjar tu propia leyenda?",
  openGraph: {
    title: "Reinos de Luthiria, nueva expansión | Souls In Xtinction TCG",
    description:
      "Reinos de Luthiria es la nueva expansión de Souls In Xtinction, Una nueva era se abre paso… Los reinos se alzan en poder, criaturas ancestrales despiertan y la guerra por el destino del mundo comienza. ¿Estás listo para conquistar Luthiria y forjar tu propia leyenda?",
    url: "https://soulsinxtinction.com/productos/reinos-de-luthiria",
    siteName: "Reinos de Luthiria",
    images: [
      {
        url: "https://soulsinxtinction.com/product-pages/rdl.webp",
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
  const product = await getProductUrl("reinos-de-luthiria");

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
      backgroundImage="/product-pages/rdlbg.webp"
      imageAlt="Reinos de Luthiria Expansión Souls"
      decklist={decklist}
    />
  );
}


