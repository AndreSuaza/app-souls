"use client";

import { useState } from "react";
import { createPortal } from "react-dom";

type InitialPointsModalProps = {
  user: { id: string; nickname: string };
  maxRounds: number;
  onConfirm: (roundsWon: number) => void;
  onCancel: () => void;
};

export const InitialPointsModal = ({
  user,
  maxRounds,
  onConfirm,
  onCancel,
}: InitialPointsModalProps) => {
  const [roundsWon, setRoundsWon] = useState("0");

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="w-80 rounded-xl border border-slate-200 bg-six-surface p-5 shadow-xl dark:border-tournament-dark-border">
        <h2 className="mb-3 text-lg font-bold text-six-ink">
          Jugador tardío
        </h2>

        <p className="mb-3 text-sm text-six-mut">
          Ingrese la cantidad de <strong>rondas ganadas</strong> para{" "}
          <strong>{user.nickname}</strong>
        </p>

        <p className="mb-2 text-xs text-six-mut">
          Máximo permitido: {maxRounds}
        </p>

        <input
          type="number"
          min={0}
          max={maxRounds}
          className="mb-4 w-full rounded-lg border border-slate-200 bg-six-surface px-2 py-1 text-six-ink focus:border-six-vio focus:outline-none focus:ring-1 focus:ring-six-vio/30 dark:border-tournament-dark-border"
          value={roundsWon}
          onChange={(e) => setRoundsWon(e.target.value)}
        />

        <div className="flex justify-end gap-2">
          <button
            className="rounded-lg border border-slate-200 bg-six-ink/5 px-3 py-1 text-six-ink hover:bg-six-ink/10 dark:border-tournament-dark-border dark:bg-white/5 dark:hover:bg-white/10"
            onClick={onCancel}
          >
            Cancelar
          </button>
          <button
            className="rounded-lg bg-six-vio px-3 py-1 text-white hover:bg-six-vio/90"
            onClick={() =>
              onConfirm(Math.min(parseInt(roundsWon, 10) || 0, maxRounds))
            }
          >
            Confirmar
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};
