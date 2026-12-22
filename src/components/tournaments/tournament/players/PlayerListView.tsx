"use client";

import clsx from "clsx";
import Image from "next/image";
import Link from "next/link";
import { IoTrashOutline } from "react-icons/io5";
import { GiCardBurn } from "react-icons/gi";
import { TbCardsFilled } from "react-icons/tb";
import { TournamentPlayerInterface } from "@/interfaces";
import { getAvatarUrl } from "@/utils/avatar-image";

type PlayerListViewProps = {
  players: TournamentPlayerInterface[];
  isFinished?: boolean;
  showMissingDeckIndicator?: boolean;
  onDeckClick?: (payload: { playerId: string; deckId: string }) => void;
  onDelete?: (playerId: string) => void;
};

export const PlayerListView = ({
  players,
  isFinished = false,
  showMissingDeckIndicator = false,
  onDeckClick,
  onDelete,
}: PlayerListViewProps) => {
  const shouldUseDeckModal = Boolean(onDeckClick);

  return (
    <ul>
      {players.map((p, idx) => (
        <li
          key={p.id}
          className="border-b border-slate-200 px-2 py-4 font-semibold text-six-ink dark:border-tournament-dark-border"
        >
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 flex-1 min-w-0">
              <span className="w-6 text-left text-six-mut">
                {idx + 1}
              </span>

              {/* Avatar */}
              <Image
                src={getAvatarUrl(p.image)}
                alt={p.playerNickname}
                title={p.playerNickname}
                width={36}
                height={36}
                className="w-9 h-9 rounded-full object-cover border border-slate-200 dark:border-tournament-dark-border"
              />

              {/* Texto */}
              <div className="flex flex-col min-w-0">
                <Link
                  href={`/perfil/${encodeURIComponent(p.playerNickname)}`}
                  className="transition hover:text-six-vio"
                  title={`Ver perfil de ${p.playerNickname}`}
                >
                  {p.playerNickname}
                </Link>

                {(p.name || p.lastname) && (
                  <span className="text-xs text-six-mut">
                    {[p.name, p.lastname].filter(Boolean).join(" ")}
                  </span>
                )}
              </div>

              {p.deckId ? (
                shouldUseDeckModal ? (
                  <button
                    type="button"
                    title="Gestionar mazo asociado"
                    onClick={() =>
                      onDeckClick?.({ playerId: p.id, deckId: p.deckId! })
                    }
                    className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-slate-200 text-six-mut transition hover:border-six-vio hover:text-six-vio dark:border-tournament-dark-border"
                  >
                    <TbCardsFilled className="h-4 w-4" />
                  </button>
                ) : (
                  <Link
                    href={`/mazos/${p.deckId}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    title="Ver mazo jugado"
                    className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-slate-200 text-six-mut transition hover:border-six-vio hover:text-six-vio dark:border-tournament-dark-border"
                  >
                    <TbCardsFilled className="h-4 w-4" />
                  </Link>
                )
              ) : (
                showMissingDeckIndicator && (
                  <span
                    title="Falta asociar mazo"
                    className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-rose-200 text-rose-500 dark:border-rose-500/50 dark:text-rose-400"
                  >
                    <GiCardBurn className="h-4 w-4" />
                  </span>
                )
              )}
            </div>

            {/* Mostrar ícono de eliminar solo si hay callback */}
            {onDelete && (
              <IoTrashOutline
                className={clsx(
                  "w-6 h-6",
                  isFinished
                    ? "text-six-mut cursor-not-allowed"
                    : "text-six-mut hover:text-red-600 dark:hover:text-red-400 cursor-pointer"
                )}
                onClick={() => {
                  if (!isFinished && onDelete) onDelete(p.id);
                }}
              />
            )}
          </div>
        </li>
      ))}
    </ul>
  );
};
