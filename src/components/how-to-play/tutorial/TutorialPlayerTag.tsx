import clsx from "clsx";
import { IoHeart } from "react-icons/io5";
import type { BoardSide } from "../board/board-zones";

type Props = {
  side: BoardSide;
  // Rol del jugador en este turno, cuando ya se decidió.
  role: "Atacante" | "Defensor" | null;
  handCount: number;
  // Almas del jugador; en móvil resume la fila del rival que no se dibuja.
  souls: { total: number; available: number };
  // Lo que dice el jugador en este paso, por ejemplo "Paso".
  say?: string;
  className?: string;
};

const chipClassName =
  "rounded-full bg-white/10 px-2 py-0.5 font-label text-[10px] uppercase tracking-[0.06em] text-white/75";

// Etiqueta pequeña con quién es cada jugador y su estado. No es una zona de
// juego: el tutorial no dibuja las manos sobre la mesa.
export const TutorialPlayerTag = ({
  side,
  role,
  handCount,
  souls,
  say,
  className,
}: Props) => (
  <div
    className={clsx(
      "flex h-5 items-center gap-1 px-1 sm:h-auto sm:gap-1.5 sm:rounded-full sm:bg-black/45 sm:px-3 sm:py-1.5 sm:backdrop-blur",
      className,
    )}
  >
    <span className="text-xs font-extrabold text-white sm:text-sm">
      {side === "own" ? "Tú" : "Rival"}
    </span>
    {role ? (
      <span
        className={clsx(
          "rounded px-1.5 py-0.5 text-[10px] font-bold leading-none",
          role === "Atacante"
            ? "bg-six-pink text-white"
            : "bg-white/15 text-white",
        )}
      >
        {role}
      </span>
    ) : null}
    <span className={clsx(chipClassName, "inline-flex items-center gap-1")}>
      <IoHeart className="h-2.5 w-2.5 text-six-pink" aria-hidden="true" />6
      <span className="sr-only">vidas</span>
    </span>
    {handCount > 0 ? (
      <span className={clsx(chipClassName, "hidden sm:inline")}>
        Mano {handCount}
      </span>
    ) : null}
    {souls.total > 0 && side === "rival" ? (
      <span className={clsx(
          chipClassName,
          "sm:hidden [@media(min-height:600px)]:hidden",
        )}>
        Almas {souls.available}/{souls.total}
      </span>
    ) : null}
    {say ? (
      <span
        key={say}
        className="ml-auto rounded-full bg-six-yel px-2.5 py-0.5 text-xs font-extrabold text-six-night motion-safe:animate-six-pop sm:ml-1"
      >
        «{say}»
      </span>
    ) : null}
  </div>
);
