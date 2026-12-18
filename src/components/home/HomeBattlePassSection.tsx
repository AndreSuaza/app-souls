"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import {
  getActiveBattlePassAction,
  syncEndedBattlePassRewardsAction,
  type PlayerBattlePassData,
  type SyncedBattlePassReward,
} from "@/actions/battle-pass/player-battle-pass.action";
import { HomeBattlePassIntro } from "@/components/home/HomeBattlePassIntro";
import { BattlePassSyncedRewardsOverlay } from "@/components/battle-pass/BattlePassSyncedRewardsOverlay";
import { ProfileBattlePassSection } from "@/components/perfil/ProfileBattlePassSection";

export const HomeBattlePassSection = () => {
  const { status } = useSession();
  const [data, setData] = useState<PlayerBattlePassData | null>(null);
  const [syncedRewards, setSyncedRewards] = useState<
    SyncedBattlePassReward[]
  >([]);
  const [hasLoaded, setHasLoaded] = useState(false);

  useEffect(() => {
    if (status !== "authenticated") {
      setData(null);
      setHasLoaded(false);
      return;
    }

    let isMounted = true;

    const loadPass = async () => {
      try {
        const syncResult = await syncEndedBattlePassRewardsAction().catch(
          () => null,
        );

        if (isMounted && syncResult && syncResult.rewards.length > 0) {
          setSyncedRewards(syncResult.rewards);
        }

        const pass = await getActiveBattlePassAction();
        if (!isMounted) return;
        setData(pass);
      } finally {
        if (isMounted) setHasLoaded(true);
      }
    };

    loadPass();

    return () => {
      isMounted = false;
    };
  }, [status]);

  // Sin sesión (o mientras se resuelve) se explica el pase y se invita a
  // registrarse; con sesión se cambia por el progreso del jugador.
  if (status !== "authenticated" || !hasLoaded) {
    return (
      <div className="px-3 sm:px-6 lg:px-8">
        <div className="mx-auto w-full max-w-[1400px]">
          <HomeBattlePassIntro />
        </div>
      </div>
    );
  }

  return (
    <>
      {data && (
        // Se muestra como un bloque redondeado con margen, no como franja de
        // borde a borde, para que no choque con la portada ni con lo que sigue.
        <div className="px-3 sm:px-6 lg:px-8">
          <div className="mx-auto w-full max-w-[1400px] overflow-hidden rounded-[2rem] lg:rounded-[3rem]">
            <ProfileBattlePassSection
              initialData={data}
              variant="embedded"
              enableClaims={false}
              runAutoSync={false}
            />
          </div>
        </div>
      )}
      <BattlePassSyncedRewardsOverlay
        rewards={syncedRewards}
        onClose={() => setSyncedRewards([])}
      />
    </>
  );
};
