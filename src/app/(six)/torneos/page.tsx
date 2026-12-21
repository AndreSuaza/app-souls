import { Suspense } from "react";
import { getPublicTournaments } from "@/actions/tournaments/get-public-tournaments.action";
import { Metadata } from "next";
import { SixPageHeader } from "@/components/ui/six/SixPageHeader";
import { PublicTournamentsList } from "@/components/tournaments/public/PublicTournamentsList";

export const metadata: Metadata = {
  title: "Torneos Souls In Xtinction TCG | Calendario",
  description:
    "Participa en los torneos oficiales de Souls In Xtinction TCG y enfrentate a los mejores jugadores. Consulta fechas, inscripciones, reglas y premios.",
  keywords: [
    "Souls In Xtinction",
    "torneos",
    "calendario",
    "eventos",
    "TCG",
    "competitivo",
  ],
  alternates: {
    canonical: "https://soulsinxtinction.com/torneos",
  },
  openGraph: {
    title: "Torneos Souls In Xtinction TCG | Calendario",
    description:
      "Participa en los torneos oficiales de Souls In Xtinction TCG y enfrentate a los mejores jugadores. Consulta fechas, inscripciones, reglas y premios.",
    url: "https://soulsinxtinction.com/torneos",
    siteName: "Torneos - Souls In Xtinction TCG",
    images: [
      {
        url: "https://soulsinxtinction.com/tournaments/SMCC-baner.jpg",
        width: 800,
        height: 600,
        alt: "Torneos Souls In Xtinction TCG",
      },
    ],
    locale: "es_ES",
    type: "website",
  },
};

export const revalidate = 600;

export default async function EventosPage() {
  const { tournaments } = await getPublicTournaments();
  const listTournaments = tournaments.map((tournament) => ({
    id: tournament.id,
    title: tournament.title,
    status: tournament.status,
    date: tournament.date.toISOString(),
    storeName: tournament.storeName,
  }));

  return (
    <div className="bg-six-paper font-display text-six-ink">
      <SixPageHeader title="Torneos" tag="Circuito competitivo" />
      <div className="mx-auto min-h-[60vh] w-full max-w-7xl px-4 pb-16 pt-8 sm:px-6 lg:px-8">
        <Suspense
          fallback={
            <div className="rounded-xl border border-dashed border-six-ink/15 bg-six-surface p-6 text-center text-sm text-six-mut">
              Cargando torneos...
            </div>
          }
        >
          <PublicTournamentsList tournaments={listTournaments} />
        </Suspense>
      </div>
    </div>
  );
}
