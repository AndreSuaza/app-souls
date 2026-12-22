"use client";

import { IoSaveOutline } from "react-icons/io5";

interface TournamentInfoActionsProps {
  hasChanges: boolean;
  onSave: () => void;
  onDiscard: () => void;
}

export const TournamentInfoActions = ({
  hasChanges,
  onSave,
  onDiscard,
}: TournamentInfoActionsProps) => {
  return (
    <div className="flex justify-between items-center">
      {hasChanges && (
        <div className="flex gap-3 ml-auto">
          <button
            onClick={onDiscard}
            className="rounded-lg border border-slate-200 bg-six-ink/5 px-4 py-2 text-six-ink transition-colors hover:bg-six-ink/10 dark:border-tournament-dark-border dark:bg-white/5 dark:hover:bg-white/10"
          >
            Descartar cambios
          </button>

          <button
            onClick={onSave}
            className="flex items-center gap-2 rounded-lg bg-six-vio px-4 py-2 text-white transition-colors hover:bg-six-vio/90"
          >
            <IoSaveOutline />
            Guardar cambios
          </button>
        </div>
      )}
    </div>
  );
};
