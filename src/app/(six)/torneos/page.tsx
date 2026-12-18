import { Suspense } from "react";
import { getPublicTournaments } from "@/actions/tournaments/get-public-tournaments.action";
import { Metadata } from "next";
import { SixPageHeader } from "@/components/ui/six/SixPageHeader";
import { PublicTournamentsHero } from "@/components/tournaments/public/PublicTournamentsHero";
import { PublicTournamentsHighlights } from "@/components/tournaments/public/PublicTournamentsHighlights";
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

const isHeroTournament = (
  tournament: Awaited<
    ReturnType<typeof getPublicTournaments>
  >["heroTournament"],
): tournament is NonNullable<
  Awaited<ReturnType<typeof getPublicTournaments>>["heroTournament"]
> & {
  status: "pending" | "in_progress";
} => {
  if (!tournament) return false;
  return tournament.status === "pending" || tournament.status === "in_progress";
};

export default async function EventosPage() {
  const { tournaments, heroTournament, tierTournaments, topPlayers } =
    await getPublicTournaments();
  const resolvedHeroTournament = isHeroTournament(heroTournament)
    ? heroTournament
    : null;
  const listTournaments = tournaments.map((tournament) => ({
    id: tournament.id,
    title: tournament.title,
    status: tournament.status,
    date: tournament.date.toISOString(),
    storeName: tournament.storeName ?? null,
  }));
  const tierListTournaments = tierTournaments.map((tournament) => ({
    id: tournament.id,
    title: tournament.title,
    status: tournament.status,
    date: tournament.date.toISOString(),
    storeName: tournament.storeName ?? null,
    tierName: tournament.tierName,
  }));

  return (
    <div className="bg-six-paper font-display text-six-ink">
      <SixPageHeader
        title="Torneos"
        tag="Circuito competitivo"
        description="Torneos oficiales en los hobby centers, resultados y los mejores jugadores del circuito."
      />
      <div className="mx-auto flex min-h-screen w-full max-w-7xl flex-col gap-12 pb-16 pt-8">
        <div className="px-4 sm:px-6 lg:px-8">
          <PublicTournamentsHero
            tournament={
              resolvedHeroTournament
                ? {
                    id: resolvedHeroTournament.id,
                    title: resolvedHeroTournament.title,
                    date: resolvedHeroTournament.date.toISOString(),
                    status: resolvedHeroTournament.status,
                  }
                : null
            }
          />
        </div>

        <div className="px-4 sm:px-6 lg:px-8">
          <Suspense
            fallback={
              <div className="rounded-xl border border-dashed border-six-ink/15 bg-six-surface p-6 text-center text-sm text-six-mut">
                Cargando destacados...
              </div>
            }
          >
            <PublicTournamentsHighlights
              tierTournaments={tierListTournaments}
              topPlayers={topPlayers}
            />
          </Suspense>
        </div>

        <div className="px-4 sm:px-6 lg:px-8">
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
    </div>
  );
}
