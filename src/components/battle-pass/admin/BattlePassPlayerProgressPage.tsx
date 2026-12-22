"use client";

import { useMemo } from "react";
import type { AdminBattlePassListItem } from "@/actions/battle-pass/admin-battle-pass.action";
import { useRememberedBattlePass } from "@/hooks/useRememberedBattlePass";
import { BattlePassPassPicker } from "./BattlePassPassPicker";
import { BattlePassPlayersPanel } from "./BattlePassPlayersPanel";

type Props = {
  // Los pases llegan cargados desde el servidor: la página no parpadea al entrar.
  initialPasses: AdminBattlePassListItem[];
};

export const BattlePassPlayerProgressPage = ({ initialPasses }: Props) => {
  const [selectedPassId, selectPass] = useRememberedBattlePass(initialPasses);
  const selectedPass = useMemo(
    () => initialPasses.find((pass) => pass.id === selectedPassId) ?? null,
    [initialPasses, selectedPassId],
  );

  return (
    <section className="space-y-4">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight text-six-ink">
          Progreso de jugadores
        </h1>
        <p className="mt-0.5 text-sm text-six-mut">
          Consulta en qué nivel va cada jugador y corrige su progreso a mano.
        </p>
      </header>

      <BattlePassPassPicker
        passes={initialPasses}
        selectedPassId={selectedPassId}
        onSelect={selectPass}
      />

      <BattlePassPlayersPanel
        key={selectedPassId ?? "sin-pase"}
        battlePassId={selectedPassId}
        passLabel={
          selectedPass
            ? `T${selectedPass.seasonNumber} · ${selectedPass.title}`
            : undefined
        }
      />
    </section>
  );
};
