import {
  getAvatars,
  getProfileBanners,
  getProfileFrames,
  getActiveTournament,
  getCosmeticStoreDataAction,
  getUserTournaments,
  getProfileDeckCountsAction,
} from "@/actions";
import { getUserById } from "@/actions/auth/find-user";
import { auth } from "@/auth";
import { getActiveBattlePassAction } from "@/actions/battle-pass/player-battle-pass.action";
import { Pefil } from "@/components/perfil/perfil";
import {
  PLAYER_COSMETIC_STORE_ENABLED,
  PLAYER_PROFILE_FRAMES_ENABLED,
} from "@/config/features";
import { Metadata } from "next";
import { redirect } from "next/navigation";

export const metadata: Metadata = {
  title: "Perfil de jugador | Souls In Xtinction TCG",
  description:
    "Gestiona tu perfil de Souls In Xtinction TCG, revisa tu progreso, torneos activos e historial, y administra tus mazos personales. Actualiza tu avatar y mantente al día con tu rendimiento competitivo.",
  keywords: [
    "Souls In Xtinction",
    "perfil",
    "jugador",
    "TCG",
    "mazos",
    "torneos",
  ],
  alternates: {
    canonical: "https://soulsinxtinction.com/perfil",
  },
  openGraph: {
    title: "Perfil de jugador | Souls In Xtinction TCG",
    description:
      "Gestiona tu perfil de Souls In Xtinction TCG, revisa tu progreso, torneos activos e historial, y administra tus mazos personales. Actualiza tu avatar y mantente al día con tu rendimiento competitivo.",
    url: "https://soulsinxtinction.com/perfil",
    siteName: "Souls In Xtinction TCG",
    images: [
      {
        url: "https://soulsinxtinction.com/souls-in-xtinction.webp",
        width: 800,
        height: 600,
        alt: "Souls In Xtinction TCG",
      },
    ],
    locale: "es_ES",
    type: "website",
  },
  robots: {
    index: false,
    follow: false,
  },
};

export default async function PerfilPage() {
  const session = await auth();
  if (!session?.user?.idd) redirect("/auth/session/refresh");

  const user = await getUserById();
  const avatars = await getAvatars();
  const banners = await getProfileBanners();
  const frames = PLAYER_PROFILE_FRAMES_ENABLED ? await getProfileFrames() : [];
  const activeTournament = await getActiveTournament();
  const tournaments = await getUserTournaments();
  const deckCounts = await getProfileDeckCountsAction();
  const cosmeticStoreData = PLAYER_COSMETIC_STORE_ENABLED
    ? await getCosmeticStoreDataAction()
    : null;
  const battlePassData = await getActiveBattlePassAction();
  // const userDecks = await getDecksByUser();

  return (
    <>
      {user && (
        <Pefil
          user={user}
          avatars={avatars}
          banners={banners}
          frames={frames}
          activeTournament={activeTournament}
          tournaments={tournaments}
          deckCounts={deckCounts}
          cosmeticStoreData={cosmeticStoreData}
          battlePassData={battlePassData}
        />
      )}
    </>
  );
}
