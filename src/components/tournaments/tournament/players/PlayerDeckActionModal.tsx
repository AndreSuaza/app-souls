"use client";

import Link from "next/link";
import { Modal } from "@/components/ui/modal/modal";

type Props = {
  deckId: string;
  canRemove: boolean;
  onRemove: () => void;
  onClose: () => void;
};

export const PlayerDeckActionModal = ({
  deckId,
  canRemove,
  onRemove,
  onClose,
}: Props) => {
  const primaryButtonClass =
    "inline-flex h-10 items-center justify-center rounded-lg bg-yellow-400 px-4 text-sm font-semibold text-six-ink transition hover:bg-yellow-300";
  const dangerButtonClass =
    "inline-flex h-10 items-center justify-center rounded-lg bg-rose-600 px-4 text-sm font-semibold text-white transition hover:bg-rose-500 disabled:cursor-not-allowed disabled:opacity-60";

  return (
    <Modal
      className="left-1/2 top-1/2 w-[92%] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-lg border border-slate-200 bg-six-surface shadow-2xl transition-all dark:border-tournament-dark-border max-h-[90dvh] overflow-y-auto"
      close={onClose}
    >
      <div className="flex w-full flex-col overflow-hidden">
        <div className="border-b border-slate-200 bg-six-ink/5 px-5 py-4 dark:border-tournament-dark-border dark:bg-white/5">
          <h2 className="text-base font-semibold text-six-ink">
            Gestionar mazo asociado
          </h2>
          <p className="mt-1 text-xs text-six-mut">
            Puedes revisar o remover el mazo antes de iniciar el torneo.
          </p>
        </div>

        <div className="flex flex-col gap-3 px-5 py-5">
          <Link
            href={`/mazos/${deckId}`}
            target="_blank"
            rel="noopener noreferrer"
            onClick={onClose}
            className={primaryButtonClass}
          >
            Ver mazo
          </Link>

          <button
            type="button"
            onClick={onRemove}
            disabled={!canRemove}
            className={dangerButtonClass}
            title={
              canRemove
                ? "Eliminar mazo asociado"
                : "Solo disponible mientras el torneo esta pendiente"
            }
          >
            Eliminar mazo
          </button>
        </div>
      </div>
    </Modal>
  );
};

