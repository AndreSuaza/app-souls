"use client";

import clsx from "clsx";
import { IoArchiveOutline, IoTrophyOutline } from "react-icons/io5";
import type { AdminBattlePassListItem } from "@/actions/battle-pass/admin-battle-pass.action";

const statusLabels: Record<AdminBattlePassListItem["status"], string> = {
  DRAFT: "Borrador",
  ACTIVE: "Activo",
  ARCHIVED: "Archivado",
};

const statusClasses: Record<AdminBattlePassListItem["status"], string> = {
  DRAFT: "bg-six-vio/10 text-six-vio",
  ACTIVE:
    "bg-emerald-50 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300",
  ARCHIVED: "bg-six-ink/5 text-six-mut dark:bg-white/10",
};

type Props = {
  passes: AdminBattlePassListItem[];
  selectedPassId: string | null;
  onSelect: (passId: string) => void;
};

// Selector de pase compartido por las pestañas del módulo.
export const BattlePassPassPicker = ({
  passes,
  selectedPassId,
  onSelect,
}: Props) => (
  <nav
    aria-label="Pase de batalla"
    className="-mx-4 min-w-0 overflow-x-auto border-y border-slate-200 bg-six-surface px-4 py-1.5 [scrollbar-width:none] dark:border-tournament-dark-border sm:mx-0 sm:rounded-xl sm:border sm:px-1.5 [&::-webkit-scrollbar]:hidden"
  >
    <div className="flex w-max min-w-full items-center gap-1.5">
      {passes.map((pass) => {
        const selected = selectedPassId === pass.id;
        const Icon =
          pass.status === "ARCHIVED" ? IoArchiveOutline : IoTrophyOutline;

        return (
          <button
            key={pass.id}
            type="button"
            aria-pressed={selected}
            onClick={() => onSelect(pass.id)}
            className={clsx(
              "flex shrink-0 items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-left transition",
              selected
                ? "bg-six-vio/10 text-six-ink ring-1 ring-inset ring-six-vio/30"
                : "text-six-mut hover:bg-six-ink/5 dark:hover:bg-white/10",
            )}
          >
            <Icon
              className={clsx(
                "h-4 w-4 shrink-0",
                selected ? "text-six-vio" : "text-six-mut",
              )}
              aria-hidden="true"
            />
            <span className="min-w-0">
              <span className="flex min-w-0 items-center gap-2">
                <span className="max-w-[180px] truncate text-sm font-semibold sm:max-w-[260px]">
                  {pass.title}
                </span>
                <span
                  className={clsx(
                    "rounded px-1.5 py-0.5 text-[10px] font-bold uppercase",
                    statusClasses[pass.status],
                  )}
                >
                  {statusLabels[pass.status]}
                </span>
              </span>
              <span className="mt-0.5 block text-[11px] tabular-nums text-six-mut">
                Temporada {pass.seasonNumber} · {pass.levelsCount} niveles ·{" "}
                {pass.claimsCount} reclamos
              </span>
            </span>
          </button>
        );
      })}

      {passes.length === 0 && (
        <p className="px-3 py-2 text-sm text-six-mut">No hay pases creados.</p>
      )}
    </div>
  </nav>
);
