"use client";

import { isPlayerRole } from "@/models/roles.models";
import { useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { useSession } from "next-auth/react";
import {
  getProfileTournament,
  type CosmeticStoreData,
  type CosmeticStoreItem,
  updateUser,
} from "@/actions";
import { getActiveTournament } from "@/actions/profile/get-active-tournament.action";
import { useToastStore, useUIStore } from "@/store";
import {
  type ActiveTournamentData,
  type TournamentSnapshot,
} from "@/interfaces";
import { type ProfileTab } from "./ProfileSectionsTabs";
import { ProfileDecksSection } from "./ProfileDecksSection";
import {
  ProfileDashboardSidebar,
  type ProfileDashboardSection,
} from "./ProfileDashboardSidebar";
import {
  PLAYER_COSMETIC_STORE_ENABLED,
  PLAYER_PROFILE_FRAMES_ENABLED,
} from "@/config/features";
import { getAvatarUrl, getAvatarValue } from "@/utils/avatar-image";
import {
  DEFAULT_PROFILE_BANNER,
  getProfileBannerValue,
} from "@/utils/profile-banner";
import { getProfileFrameValue } from "@/utils/profile-frame";
import { updateUserBanner, updateUserFrame } from "@/actions";
import { ProfileGeneralSection } from "./ProfileGeneralSection";
import { ProfileCustomizeSection } from "./ProfileCustomizeSection";
import { ProfileActiveTournamentHeader } from "./ProfileActiveTournamentHeader";
import { ProfileSectionHeader } from "./ProfileSectionHeader";
import { ProfileSecuritySection } from "./ProfileSecuritySection";
import { ProfileRedeemCodeSection } from "./ProfileRedeemCodeSection";
import { ProfileTournamentsSection } from "./ProfileTournamentsSection";
import {
  syncEndedBattlePassRewardsAction,
  type PlayerBattlePassData,
  type SyncedBattlePassReward,
} from "@/actions/battle-pass/player-battle-pass.action";
import { BattlePassSyncedRewardsOverlay } from "@/components/battle-pass/BattlePassSyncedRewardsOverlay";
import type {
  DeckCounts,
  ProfileCosmeticItem,
  ProfileUser,
  TournamentHistoryItem,
} from "./ProfileSection.types";

const ProfileStoreSection = dynamic(() =>
  import("./ProfileStoreSection").then((mod) => mod.ProfileStoreSection),
);

// interface Archetype {
//   name: string| null;
// }

const addProfileCosmetic = (
  items: ProfileCosmeticItem[],
  cosmetic: ProfileCosmeticItem,
) => {
  if (items.some((item) => item.id === cosmetic.id)) return items;

  return [
    ...items,
    {
      id: cosmetic.id,
      name: cosmetic.name,
      imageUrl: cosmetic.imageUrl,
    },
  ].sort((a, b) => a.name.localeCompare(b.name));
};

const markStoreCosmeticOwned = (
  items: CosmeticStoreItem[],
  cosmeticId: string,
) =>
  items.map((item) =>
    item.id === cosmeticId
      ? {
          ...item,
          owned: true,
        }
      : item,
  );

const formatProfilePv = (value: number) =>
  new Intl.NumberFormat("es-CO", { maximumFractionDigits: 0 }).format(value);

// interface Deck {
//   id: string;
//   name: string;
//   imagen: string;
//   cards: string;
//   likesCount: number;
//   createdAt: Date;
//   user: User;
//   archetype: Archetype;
// }

interface Props {
  user: ProfileUser;
  avatars: ProfileCosmeticItem[];
  banners: ProfileCosmeticItem[];
  frames: ProfileCosmeticItem[];
  activeTournament: ActiveTournamentData | null;
  tournaments: TournamentHistoryItem[];
  deckCounts: DeckCounts;
  cosmeticStoreData: CosmeticStoreData | null;
  battlePassData: PlayerBattlePassData | null;
  initialSection?: ProfileDashboardSection;
}

const sectionTitles: Record<ProfileDashboardSection, string> = {
  general: "Vista general",
  "battle-pass": "Pase de batalla",
  avatar: "Personalizar",
  banner: "Personalizar",
  store: "Tienda",
  redeem: "Canjear código",
  decks: "Mazos",
  tournaments: "Torneos",
  security: "Seguridad",
};
const sectionDescriptions: Record<ProfileDashboardSection, string> = {
  general: "Resumen público y estadísticas principales del jugador.",
  "battle-pass": "Avanza jugando torneos y reclama recompensas gratuitas.",
  avatar: "Cambia tu avatar y el fondo de tu perfil desde un solo lugar.",
  banner: "Cambia tu avatar y el fondo de tu perfil desde un solo lugar.",
  store: "Consulta tu saldo y accede a cosméticos canjeables.",
  redeem: "Desbloquea un cosmético con un código promocional.",
  decks: "Administra tus mazos guardados y competitivos.",
  tournaments: "Revisa torneos actuales, recientes e historial competitivo.",
  security: "Actualiza credenciales y opciones de acceso.",
};

const isCompetitiveActiveTournament = (
  tournament: TournamentSnapshot | null | undefined,
) => {
  if (!tournament) return false;

  const status = tournament.tournament.status;
  const tierName = tournament.tournament.typeTournamentName ?? "";

  return (
    (status === "pending" || status === "in_progress") &&
    (tierName === "Tier 1" || tierName === "Tier 2")
  );
};

export const Pefil = ({
  user,
  avatars,
  banners,
  frames,
  activeTournament,
  tournaments,
  deckCounts,
  cosmeticStoreData,
  battlePassData,
  initialSection = "general",
}: Props) => {
  const showToast = useToastStore((state) => state.showToast);
  const showLoading = useUIStore((state) => state.showLoading);
  const hideLoading = useUIStore((state) => state.hideLoading);
  const { data: session, update } = useSession();
  const hasSession = Boolean(session?.user?.idd ?? user.email);
  const shouldShowStore =
    PLAYER_COSMETIC_STORE_ENABLED && Boolean(cosmeticStoreData);
  const fallbackStoreData: CosmeticStoreData = useMemo(
    () => ({
      isAuthenticated: hasSession,
      currentSeasonNumber: 0,
      victoryPoints: user.victoryPoints ?? 0,
      featured: [],
      items: [],
    }),
    [hasSession, user.victoryPoints],
  );
  const initialStoreData = cosmeticStoreData ?? fallbackStoreData;
  const [activeSection, setActiveSection] = useState<ProfileDashboardSection>(
    initialSection === "battle-pass" ? "general" : initialSection,
  );
  const [baseAvatar, setBaseAvatar] = useState(getAvatarValue(user.image));
  const [selectedAvatar, setSelectedAvatar] = useState(baseAvatar);
  const [baseBanner, setBaseBanner] = useState(
    getProfileBannerValue(user.bannerImage ?? DEFAULT_PROFILE_BANNER),
  );
  const [selectedBanner, setSelectedBanner] = useState(baseBanner);
  const [baseFrame, setBaseFrame] = useState(
    PLAYER_PROFILE_FRAMES_ENABLED ? getProfileFrameValue(user.frameImage) : "",
  );
  const [selectedFrame, setSelectedFrame] = useState(baseFrame);
  const [avatarItems, setAvatarItems] = useState(avatars);
  const [bannerItems, setBannerItems] = useState(banners);
  const [frameItems, setFrameItems] = useState(frames);
  const [storeData, setStoreData] = useState(initialStoreData);
  const [victoryPoints, setVictoryPoints] = useState(
    user.victoryPoints ?? initialStoreData.victoryPoints,
  );
  const [syncedBattlePassRewards, setSyncedBattlePassRewards] = useState<
    SyncedBattlePassReward[]
  >([]);
  const [activeTournamentState, setActiveTournamentState] =
    useState<ActiveTournamentData | null>(activeTournament);

  useEffect(() => {
    if (!hasSession) return;

    let isMounted = true;

    syncEndedBattlePassRewardsAction()
      .then((result) => {
        if (!isMounted) return;
        if (result.awardedPv > 0) {
          setVictoryPoints((current) => current + result.awardedPv);
          setStoreData((current) => ({
            ...current,
            victoryPoints: current.victoryPoints + result.awardedPv,
          }));
        }
        if (result.rewards.length > 0) {
          setSyncedBattlePassRewards(result.rewards);
        }
      })
      .catch(() => undefined);

    return () => {
      isMounted = false;
    };
  }, [hasSession, showToast]);

  useEffect(() => {
    if (!shouldShowStore && activeSection === "store") {
      setActiveSection("general");
    }
  }, [activeSection, shouldShowStore]);

  useEffect(() => {
    let isActive = true;

    const refreshActiveTournament = async () => {
      if (!hasSession) return;

      try {
        const refreshed = await getActiveTournament();
        if (!isActive) return;
        setActiveTournamentState(refreshed);
      } catch (error) {
        if (!isActive) return;
        showToast(
          error instanceof Error
            ? error.message
            : "No se pudo actualizar el torneo activo",
          "error",
        );
      }
    };

    void refreshActiveTournament();

    return () => {
      isActive = false;
    };
  }, [hasSession, showToast]);

  useEffect(() => {
    const nextAvatar = getAvatarValue(user.image);
    setBaseAvatar(nextAvatar);
    setSelectedAvatar(nextAvatar);
  }, [user.image]);

  useEffect(() => {
    const nextBanner = getProfileBannerValue(
      user.bannerImage ?? DEFAULT_PROFILE_BANNER,
    );
    setBaseBanner(nextBanner);
    setSelectedBanner(nextBanner);
  }, [user.bannerImage]);

  useEffect(() => {
    const nextFrame = PLAYER_PROFILE_FRAMES_ENABLED
      ? getProfileFrameValue(user.frameImage)
      : "";
    setBaseFrame(nextFrame);
    setSelectedFrame(nextFrame);
  }, [user.frameImage]);

  useEffect(() => {
    setAvatarItems(avatars);
  }, [avatars]);

  useEffect(() => {
    setBannerItems(banners);
  }, [banners]);

  useEffect(() => {
    setFrameItems(frames);
  }, [frames]);

  useEffect(() => {
    setStoreData(initialStoreData);
  }, [initialStoreData]);

  useEffect(() => {
    setVictoryPoints(user.victoryPoints ?? initialStoreData.victoryPoints);
  }, [initialStoreData.victoryPoints, user.victoryPoints]);

  const handleSelectAvatar = (avatar: ProfileCosmeticItem) => {
    setSelectedAvatar(getAvatarValue(avatar.imageUrl));
  };

  const handleSelectBanner = (banner: ProfileCosmeticItem) => {
    setSelectedBanner(getProfileBannerValue(banner.imageUrl));
  };

  const handleSelectFrame = (frame: ProfileCosmeticItem | null) => {
    if (!PLAYER_PROFILE_FRAMES_ENABLED) return;
    setSelectedFrame(frame ? getProfileFrameValue(frame.imageUrl) : "");
  };

  const hasAvatarChanges =
    selectedAvatar !== baseAvatar ||
    (PLAYER_PROFILE_FRAMES_ENABLED && selectedFrame !== baseFrame);
  const hasBannerChanges = selectedBanner !== baseBanner;

  const cancelAvatarChanges = () => {
    setSelectedAvatar(baseAvatar);
    setSelectedFrame(baseFrame);
  };

  const cancelBannerChanges = () => {
    setSelectedBanner(baseBanner);
  };

  const handleSaveAvatarCosmetics = async () => {
    if (!hasAvatarChanges) {
      showToast("No hay cambios por guardar", "info");
      return;
    }

    showLoading("Guardando avatar...");

    try {
      const avatarChanged = selectedAvatar !== baseAvatar;
      const frameChanged =
        PLAYER_PROFILE_FRAMES_ENABLED && selectedFrame !== baseFrame;

      if (avatarChanged) {
        await updateUser(selectedAvatar);
      }

      if (frameChanged) {
        await updateUserFrame(selectedFrame || null);
      }

      if (avatarChanged) {
        // Sincroniza el avatar en la sesion para reflejarlo en el top menu.
        await update({ user: { image: selectedAvatar } });
      }

      setBaseAvatar(selectedAvatar);
      if (PLAYER_PROFILE_FRAMES_ENABLED) {
        setBaseFrame(selectedFrame);
      }
      showToast("Avatar actualizado correctamente", "success");
    } catch (error) {
      showToast(
        error instanceof Error ? error.message : "No se pudo guardar el avatar",
        "error",
      );
    } finally {
      hideLoading();
    }
  };

  const handleSaveBanner = async () => {
    if (!hasBannerChanges) {
      showToast("No hay cambios por guardar", "info");
      return;
    }

    showLoading("Guardando fondo...");

    try {
      await updateUserBanner(selectedBanner);
      setBaseBanner(selectedBanner);
      showToast("Fondo actualizado correctamente", "success");
    } catch (error) {
      showToast(
        error instanceof Error ? error.message : "No se pudo guardar el fondo",
        "error",
      );
    } finally {
      hideLoading();
    }
  };

  const cancelCustomization = () => {
    cancelAvatarChanges();
    cancelBannerChanges();
  };

  // Un solo botón guarda lo que haya cambiado: avatar, marco y fondo.
  const handleSaveCustomization = async () => {
    if (hasAvatarChanges) await handleSaveAvatarCosmetics();
    if (hasBannerChanges) await handleSaveBanner();
  };

  const isPlayer = isPlayerRole(user.role);

  const handleCosmeticPurchase = (
    cosmetic: CosmeticStoreItem,
    nextVictoryPoints: number,
  ) => {
    setVictoryPoints(nextVictoryPoints);
    setStoreData((current) => ({
      ...current,
      victoryPoints: nextVictoryPoints,
      featured: markStoreCosmeticOwned(current.featured, cosmetic.id),
      items: markStoreCosmeticOwned(current.items, cosmetic.id),
    }));

    if (cosmetic.type === "AVATAR") {
      setAvatarItems((current) => addProfileCosmetic(current, cosmetic));
      return;
    }

    if (cosmetic.type === "BANNER") {
      setBannerItems((current) => addProfileCosmetic(current, cosmetic));
      return;
    }

    setFrameItems((current) => addProfileCosmetic(current, cosmetic));
  };

  const matchesPlayed = user.matchesPlayed ?? 0;
  const eloPoints = user.eloPoints ?? 0;
  // Mantiene la misma formula de winrate usada en el ranking de /torneos.
  const winrateRaw = matchesPlayed > 0 ? (eloPoints / matchesPlayed) * 100 : 0;
  const winrate = Math.min(100, Math.max(0, Math.round(winrateRaw)));
  const tournamentsPlayed = user.tournamentsPlayed ?? 0;
  const deckCountToShow = hasSession
    ? deckCounts.totalDecks
    : deckCounts.publicDecks;
  const fullName = [user.name, user.lastname].filter(Boolean).join(" ");
  const hasTournamentTab =
    isPlayer &&
    Boolean(
      activeTournamentState?.currentTournament ||
      activeTournamentState?.lastTournament,
    );
  const tournamentTabLabel = activeTournamentState?.currentTournament
    ? "Torneo actual"
    : "Último torneo";
  const showHistoryTab = isPlayer;
  const activeCompetitiveTournament = isCompetitiveActiveTournament(
    activeTournamentState?.currentTournament,
  )
    ? activeTournamentState?.currentTournament
    : isCompetitiveActiveTournament(activeTournamentState?.lastTournament)
      ? activeTournamentState?.lastTournament
      : null;
  const [selectedTournament, setSelectedTournament] =
    useState<TournamentSnapshot | null>(null);
  const availableTabs = useMemo(() => {
    const tabs: ProfileTab[] = [];
    if (hasTournamentTab) tabs.push("tournament");
    if (showHistoryTab) tabs.push("history");
    if (selectedTournament) tabs.push("selected");
    return tabs;
  }, [hasTournamentTab, showHistoryTab, selectedTournament]);
  const [activeTab, setActiveTab] = useState<ProfileTab>(
    availableTabs[0] ?? "history",
  );

  useEffect(() => {
    if (!availableTabs.includes(activeTab)) {
      setActiveTab(availableTabs[0] ?? "history");
    }
  }, [activeTab, availableTabs]);

  const scrollToContent = () => {
    const target = document.getElementById("perfil-content");
    if (!target) return;

    // Solo se mueve la página si el inicio del contenido quedó fuera de la
    // vista; si ya se ve, cambiar de sección no debe desplazar nada.
    const top = target.getBoundingClientRect().top;
    const headerOffset = 96;
    if (top >= 0 && top <= window.innerHeight * 0.5) return;

    window.scrollTo({
      top: Math.max(0, window.scrollY + top - headerOffset),
      behavior: "smooth",
    });
  };

  const handleSectionChange = (section: ProfileDashboardSection) => {
    setActiveSection(section);
    window.setTimeout(scrollToContent, 0);
  };

  const handleTabShortcut = (tab: ProfileTab) => {
    // Asegura que el contenido del tab quede visible al cambiar desde el banner.
    setActiveSection(tab === "decks" ? "decks" : "tournaments");
    setActiveTab(tab);
    window.setTimeout(scrollToContent, 0);
  };

  const profileTournamentData: ActiveTournamentData = useMemo(
    () => ({
      currentUserId: session?.user?.idd ?? "",
      inProgressCount: 0,
      currentTournament: null,
      lastTournament: null,
    }),
    [session?.user?.idd],
  );

  const handleOpenTournamentFromHistory = async (tournamentId: string) => {
    // Obtiene el snapshot del torneo para mostrarlo en el tab dedicado.
    showLoading("Cargando torneo...");
    try {
      const snapshot = await getProfileTournament({ tournamentId });
      setSelectedTournament(snapshot);
      setActiveSection("tournaments");
      setActiveTab("selected");
      window.setTimeout(scrollToContent, 0);
    } catch (error) {
      showToast(
        error instanceof Error ? error.message : "No se pudo cargar el torneo",
        "error",
      );
    } finally {
      hideLoading();
    }
  };

  return (
    <div className="min-h-screen bg-six-paper font-display text-six-ink">
      <div className="mx-auto grid w-full max-w-[1500px] gap-6 px-3 pb-10 pt-6 sm:px-6 lg:grid-cols-[300px_minmax(0,1fr)] lg:px-8">
        <ProfileDashboardSidebar
          activeSection={activeSection === "banner" ? "avatar" : activeSection}
          onChange={handleSectionChange}
          avatarSrc={getAvatarUrl(baseAvatar || user.image)}
          nickname={user.nickname}
          fullName={fullName}
          hasActiveBattlePass={Boolean(battlePassData)}
        />

        <main id="perfil-content" className="min-w-0 space-y-5">
          {activeSection === "general" && activeCompetitiveTournament ? (
            <ProfileActiveTournamentHeader
              tournamentSnapshot={activeCompetitiveTournament}
              currentUserId={activeTournamentState?.currentUserId ?? ""}
              hasSession={hasSession}
            />
          ) : activeSection === "general" ? null : (
            <ProfileSectionHeader
              title={sectionTitles[activeSection]}
              description={sectionDescriptions[activeSection]}
              rightSlot={
                shouldShowStore && activeSection === "store" ? (
                  <div className="grid gap-3 sm:grid-cols-2 xl:w-[360px]">
                    <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 shadow-six-soft dark:border-amber-400/30 dark:bg-amber-500/10">
                      <p className="text-[11px] font-semibold text-amber-700 dark:text-amber-200/80">
                        PV disponibles
                      </p>
                      <p className="mt-2 text-3xl font-bold text-amber-700 dark:text-amber-100">
                        {formatProfilePv(victoryPoints)} PV
                      </p>
                    </div>
                    <div className="rounded-2xl border border-six-ink/10 bg-six-paper px-4 py-3 text-sm shadow-six-soft">
                      <p className="text-[11px] font-semibold text-six-mut">
                        Temporada actual
                      </p>
                      <p className="mt-2 text-3xl font-bold text-six-mag">
                        {storeData.currentSeasonNumber}
                      </p>
                    </div>
                  </div>
                ) : undefined
              }
            />
          )}

          {activeSection === "general" && (
            <ProfileGeneralSection
              user={user}
              fullName={fullName}
              selectedAvatar={selectedAvatar}
              selectedBanner={selectedBanner}
              selectedFrame={selectedFrame}
              matchesPlayed={matchesPlayed}
              winrate={winrate}
              tournamentsPlayed={tournamentsPlayed}
              deckCountToShow={deckCountToShow}
              victoryPoints={victoryPoints}
              onSectionChange={handleSectionChange}
              onTabShortcut={handleTabShortcut}
            />
          )}

          {(activeSection === "avatar" || activeSection === "banner") && (
            <ProfileCustomizeSection
              key={activeSection}
              nickname={user.nickname}
              fullName={fullName}
              userImage={user.image}
              selectedAvatar={selectedAvatar}
              selectedFrame={selectedFrame}
              selectedBanner={selectedBanner}
              avatarItems={avatarItems}
              frameItems={frameItems}
              bannerItems={bannerItems}
              hasChanges={hasAvatarChanges || hasBannerChanges}
              initialTab={activeSection === "banner" ? "banner" : "avatar"}
              onSelectAvatar={handleSelectAvatar}
              onSelectFrame={handleSelectFrame}
              onSelectBanner={handleSelectBanner}
              onCancel={cancelCustomization}
              onSave={handleSaveCustomization}
            />
          )}

          {shouldShowStore && activeSection === "store" && (
            <ProfileStoreSection
              storeData={storeData}
              onPurchase={handleCosmeticPurchase}
            />
          )}

          {activeSection === "redeem" && <ProfileRedeemCodeSection />}

          {activeSection === "decks" && (
            <ProfileDecksSection hasSession={hasSession} />
          )}

          {activeSection === "tournaments" && (
            <ProfileTournamentsSection
              activeTab={activeTab}
              onChangeTab={setActiveTab}
              tournamentTabLabel={tournamentTabLabel}
              activeTournament={activeTournamentState}
              fallbackTournamentData={profileTournamentData}
              hasSession={hasSession}
              isPlayer={isPlayer}
              hasTournamentTab={hasTournamentTab}
              showHistoryTab={showHistoryTab}
              tournaments={tournaments}
              selectedTournament={selectedTournament}
              onSelectTournament={handleOpenTournamentFromHistory}
            />
          )}

          {activeSection === "security" && (
            <ProfileSecuritySection hasSession={hasSession} />
          )}
        </main>
      </div>
      <BattlePassSyncedRewardsOverlay
        rewards={syncedBattlePassRewards}
        onClose={() => setSyncedBattlePassRewards([])}
      />
    </div>
  );
};
