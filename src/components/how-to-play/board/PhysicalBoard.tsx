import Image from "next/image";
import clsx from "clsx";
import type { ReactNode } from "react";
import { BoardSide } from "./BoardSide";
import type { BoardZoneId } from "./board-zones";

type Props = {
  // Zonas resaltadas en el paso actual del tutorial.
  highlight?: BoardZoneId[];
  // Oscurece todo menos las zonas resaltadas, para que se vea de qué se habla.
  spotlight?: boolean;
  // Muestra de quién es cada mitad de la mesa.
  sideLabels?: boolean;
  // Lo que hay en cada zona (cartas, mazos); una zona sin contenido muestra
  // su rótulo, como el tapete vacío.
  contents?: Partial<Record<BoardZoneId, ReactNode>>;
  // Resumen del rival que en móvil sustituye a su fila de mazos y almas.
  rivalSummary?: ReactNode;
  className?: string;
};

const Emblem = () => (
  <Image
    src="/global/RuedaSouls.svg"
    alt=""
    width={56}
    height={56}
    className="h-7 w-7 opacity-60 sm:h-11 sm:w-11 lg:h-14 lg:w-14"
  />
);

// Tablero del juego físico dibujado en código: mismas zonas y posiciones que
// el tapete impreso, para poder resaltar y animar cada una. Es oscuro en los
// dos temas, como el tapete real.
export const PhysicalBoard = ({
  highlight = [],
  spotlight = false,
  sideLabels = false,
  contents = {},
  rivalSummary,
  className,
}: Props) => {
  const highlighted = new Set(highlight);

  return (
    <div
      role="group"
      aria-label="Tablero de juego"
      className={clsx(
        "relative isolate mx-auto w-full max-w-[880px] rounded-2xl bg-six-night bg-[radial-gradient(ellipse_at_center,rgb(116_34_255/0.22),transparent_70%)] p-1.5 font-display ring-1 ring-white/10 sm:rounded-3xl sm:p-4 lg:p-6",
        className,
      )}
    >
      <div
        aria-hidden="true"
        className={clsx(
          "pointer-events-none absolute inset-0 z-[15] rounded-[inherit] bg-[#0805106b] transition-opacity duration-300",
          spotlight ? "opacity-100" : "opacity-0",
        )}
      />

      {sideLabels ? (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[18] grid grid-rows-2 rounded-[inherit]"
        >
          {/* Rojo para el rival y azul para ti, como en el simulador. */}
          {["Tu rival", "Tu lado"].map((label, index) => (
            <div
              key={label}
              className={clsx(
                "grid place-items-center motion-safe:animate-six-up",
                index === 0
                  ? "rounded-t-[inherit] bg-[rgb(255_84_95/0.3)] shadow-[inset_0_0_0_2px_rgb(255_84_95/0.8)]"
                  : "rounded-b-[inherit] bg-[rgb(69_166_255/0.3)] shadow-[inset_0_0_0_2px_rgb(69_166_255/0.8)]",
              )}
              style={{ animationDelay: `${index * 0.25}s` }}
            >
              <span className="rounded-full bg-black/60 px-4 py-1.5 text-base font-extrabold tracking-tight text-white backdrop-blur sm:text-3xl">
                {label}
              </span>
            </div>
          ))}
        </div>
      ) : null}

      {rivalSummary ? (
        <div className="mb-1.5 sm:hidden">{rivalSummary}</div>
      ) : null}

      <BoardSide
        side="rival"
        highlight={highlighted}
        pointerZone={highlight[0]}
        contents={contents}
      />

      <div
        data-zone="spells"
        data-highlighted={highlighted.has("spells") || undefined}
        className={clsx(
          "my-1.5 grid grid-cols-8 items-center gap-1 rounded-xl py-1.5 transition duration-300 sm:my-2.5 sm:gap-2 sm:py-3 lg:gap-2.5",
          highlighted.has("spells") &&
            "relative z-[16] bg-six-yel/[0.07] shadow-[0_0_0_2px_rgb(255_218_145/0.9),0_0_18px_4px_rgb(255_190_80/0.6)]",
        )}
      >
        <div className="flex justify-center">
          <Emblem />
        </div>
        <div className="col-span-6 flex min-h-[2.25rem] items-center justify-center sm:min-h-[4rem]">
          {contents.spells ?? (
            <span className="font-display text-xs font-extrabold uppercase tracking-[0.14em] text-white/25 sm:text-xl lg:text-2xl">
              Zona de conjuros
            </span>
          )}
        </div>
        <div className="flex justify-center">
          <Emblem />
        </div>
      </div>

      <BoardSide
        side="own"
        highlight={highlighted}
        pointerZone={highlight[0]}
        contents={contents}
      />
    </div>
  );
};
