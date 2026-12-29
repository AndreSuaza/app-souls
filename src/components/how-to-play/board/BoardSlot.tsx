import clsx from "clsx";
import { IoCaretDown } from "react-icons/io5";
import type { ReactNode } from "react";
import type { BoardZoneId } from "./board-zones";

type Props = {
  id: BoardZoneId;
  // Rótulo de la zona; se muestra dentro del hueco mientras está vacío.
  label?: string;
  // "card" guarda la proporción de una carta; "tab" es la media casilla de
  // la zona de combate; "wide" ocupa el ancho que le dé la cuadrícula.
  shape?: "card" | "tab" | "wide";
  // Lado del que se abre la media casilla de combate.
  open?: "top" | "bottom";
  highlighted?: boolean;
  // Flecha que señala la zona, como en el tutorial del simulador.
  pointer?: boolean;
  className?: string;
  children?: ReactNode;
};

// Hueco del tablero: un contorno fino como el del tapete impreso.
export const BoardSlot = ({
  id,
  label,
  shape = "card",
  open = "top",
  highlighted = false,
  pointer = false,
  className,
  children,
}: Props) => (
  <div
    data-zone={id}
    data-highlighted={highlighted || undefined}
    className={clsx(
      "relative flex min-w-0 items-center justify-center border border-white/40 transition duration-300",
      shape === "card" && "aspect-[5/7] rounded-[10%/7%]",
      shape === "wide" && "h-full rounded-lg sm:rounded-xl",
      shape === "tab" &&
        (open === "top"
          ? "aspect-[25/8] rounded-b-lg border-t-0 sm:rounded-b-xl"
          : "aspect-[25/8] rounded-t-lg border-b-0 sm:rounded-t-xl"),
      // La zona resaltada queda por encima del velo que oscurece el resto.
      highlighted &&
        "z-[16] border-six-yel bg-six-yel/[0.07] shadow-[0_0_0_2px_rgb(255_218_145/0.9),0_0_18px_4px_rgb(255_190_80/0.6),inset_0_0_12px_rgb(255_220_140/0.3)]",
      className,
    )}
  >
    {highlighted && pointer ? (
      <IoCaretDown
        aria-hidden="true"
        className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-1 h-5 w-5 -translate-x-1/2 text-six-yel drop-shadow-[0_1px_3px_rgb(0_0_0/0.8)] motion-safe:animate-bounce sm:h-7 sm:w-7"
      />
    ) : null}
    {children ??
      (label ? (
        <span className="px-0.5 text-center font-label text-[6px] uppercase leading-tight tracking-normal text-white/60 sm:text-[9px] sm:tracking-[0.06em] lg:text-[10px]">
          {label}
        </span>
      ) : null)}
  </div>
);
