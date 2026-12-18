import { getStoreDetailAction } from "@/actions";
import { StoreDetailInfo } from "@/components/stores/StoreDetailInfo";
import { StoreDetailMap } from "@/components/stores/StoreDetailMap";
import { Metadata } from "next";
import { notFound } from "next/navigation";

type Props = {
  params: Promise<{ id: string }>;
};

export const revalidate = 3600;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const detail = await getStoreDetailAction({ storeSlug: id });

  if (!detail) {
    return {
      title: "Tienda no encontrada | Souls In Xtinction",
      description: "No se encontro la tienda solicitada.",
    };
  }

  const { store } = detail;
  const description = `Conoce ${store.name} en ${store.city}, ${store.country}. Ubicación, horarios y contacto directo para visitar esta tienda oficial de Souls In Xtinction TCG y encontrar cartas, mazos y expansiones.`;

  return {
    title: `${store.name} | Tiendas Souls In Xtinction`,
    description,
    keywords: [
      "Souls In Xtinction",
      "tiendas",
      "cartas",
      "mazos",
      "TCG",
      store.city,
      store.country,
    ],
    alternates: {
      canonical: `https://soulsinxtinction.com/tiendas/${store.slug}`,
    },
    openGraph: {
      title: `${store.name} | Tiendas Souls In Xtinction`,
      description,
      url: `https://soulsinxtinction.com/tiendas/${store.slug}`,
      siteName: "Souls In Xtinction TCG",
      images: [
        {
          url: "https://soulsinxtinction.com/souls-in-xtinction.webp",
          width: 800,
          height: 600,
          alt: store.name,
        },
      ],
      locale: "es_ES",
      type: "website",
    },
  };
}

export default async function Page({ params }: Props) {
  const { id } = await params;
  const detail = await getStoreDetailAction({ storeSlug: id });

  if (!detail) {
    notFound();
  }

  return (
    <section className="bg-six-paper font-display text-six-ink">
      <div className="mx-auto w-full max-w-[1400px] px-3 py-6 sm:px-6 lg:px-8 lg:py-8">
        <div className="grid gap-6 lg:grid-cols-2 lg:items-start">
          <StoreDetailInfo
            store={detail.store}
            tournaments={detail.tournaments}
          />

          <div className="relative h-[60vh] overflow-hidden rounded-[2rem] shadow-six-pop lg:sticky lg:top-[88px] lg:h-[calc(100vh-120px)]">
            <StoreDetailMap store={detail.store} />
          </div>
        </div>
      </div>
    </section>
  );
}
