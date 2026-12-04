"use client";

import { useState } from "react";
import Image from "next/image";
import { useSession } from "next-auth/react";
import { assignCosmeticAction } from "@/actions/profile/assign-cosmetic.action";
import { Modal } from "@/components/ui/modal/modal";
import { PlayerSearchInput } from "@/components/tournaments/tournament/players/PlayerSearchInput";
import type { UserSummaryInterface } from "@/interfaces";
import { useAlertConfirmationStore, useToastStore } from "@/store";
import { toAssetStorageUrl } from "@/utils/asset-path";

const excludedPlayers: string[] = [];

export function AssignCosmeticModal({ item, close }: {
  item: { id: string; name: string; imageUrl: string };
  close: () => void;
}) {
  const [player, setPlayer] = useState<UserSummaryInterface | null>(null);
  const [saving, setSaving] = useState(false);
  const { data: session } = useSession();
  const me = session?.user;
  const toast = useToastStore((state) => state.showToast);
  const openConfirmation = useAlertConfirmationStore((state) => state.openAlertConfirmation);
  function confirmAssignment() {
    if (!player || saving) return;
    openConfirmation({
      text: "¿Asignar este cosmético?",
      description: `Se asignará «${item.name}» a ${player.nickname}.`,
      action: async () => {
        setSaving(true);
        try {
          const result = await assignCosmeticAction({ userId: player.id, avatarId: item.id });
          if (result.alreadyOwned) {
            toast(`${player.nickname} ya tiene este cosmético.`, "warning");
          } else {
            toast(`${item.name} asignado a ${player.nickname}.`, "success");
          }
          return true;
        } catch (error) {
          toast(error instanceof Error ? error.message : "No se pudo asignar el cosmético.", "error");
          return false;
        } finally {
          setSaving(false);
        }
      },
      onSuccess: close,
    });
  }
  return (
    <Modal className="inset-0 flex items-center justify-center p-4" hideCloseButton close={() => { if (!saving) close(); }}>
      <div role="dialog" aria-modal="true" aria-label="Asignar cosmético" className="w-full max-w-md space-y-4 rounded-xl border bg-white p-5 text-slate-900 dark:border-tournament-dark-border dark:bg-tournament-dark-surface dark:text-slate-100">
        <h2 className="text-lg font-semibold">Asignar a jugador</h2>
        <div className="flex items-center gap-3">
          <Image src={toAssetStorageUrl(item.imageUrl)} alt="" width={64} height={64} className="h-16 w-16 object-contain" />
          <strong>{item.name}</strong>
        </div>
        {player ? (
          <div className="flex items-center justify-between gap-2">
            <span>Jugador: <strong>{player.nickname}</strong></span>
            <button disabled={saving} onClick={() => setPlayer(null)} className="text-sm underline">Cambiar</button>
          </div>
        ) : (
          <PlayerSearchInput existingPlayersIds={excludedPlayers} onSelectUser={setPlayer}
            additionalUser={me?.role === "admin" && me.idd ? {
              id: me.idd, nickname: me.nickname || me.name || "Mi cuenta",
              name: me.name ?? undefined, lastname: me.lastname ?? undefined, image: me.image,
            } : undefined}
          />
        )}
        <div className="flex justify-end gap-2">
          <button disabled={saving} onClick={close} className="rounded-lg border border-slate-300 px-3 py-2 text-sm transition-colors hover:bg-slate-100 dark:border-slate-500 dark:bg-tournament-dark-muted dark:hover:bg-tournament-dark-muted-hover">Cancelar</button>
          <button disabled={!player || saving} onClick={confirmAssignment} className="rounded-lg bg-purple-600 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50">{saving ? "Asignando…" : "Asignar cosmético"}</button>
        </div>
      </div>
    </Modal>
  );
}
