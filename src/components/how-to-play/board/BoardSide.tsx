import clsx from "clsx";
import type { ReactNode } from "react";
import { BoardSlot } from "./BoardSlot";
import {
  FIELD_SLOTS,
  ZONE_LABELS,
  zoneId,
  type BoardSide as Side,
  type BoardZone,
  type BoardZoneId,
} from "./board-zones";

type Props = {
  side: Side;
  highlight: ReadonlySet<BoardZoneId>;
  // Zona que lleva la flecha: la primera resaltada del paso.
  pointerZone?: BoardZoneId;
  contents: Partial<Record<BoardZoneId, ReactNode>>;
};

const rowClassName = "grid grid-cols-8 gap-1 sm:gap-2 lg:gap-2.5";

// Nombre de la fila: una leyenda pequeña montada sobre el borde de las
// casillas, como el rótulo de un recuadro.
const RowLegend = ({
  children,
  edge,
}: {
  children: string;
  edge: "top" | "bottom";
}) => (
  <span
    aria-hidden="true"
    className={clsx(
      "pointer-events-none absolute left-1/2 z-[1] -translate-x-1/2 whitespace-nowrap rounded-full bg-[#1b0a33] px-1.5 font-label text-[6px] uppercase leading-none tracking-[0.14em] text-white/55 sm:px-2.5 sm:text-[9px] lg:text-[10px]",
      edge === "top" ? "top-0 -translate-y-1/2" : "bottom-0 translate-y-1/2",
    )}
  >
    {children}
  </span>
);

// Rótulo de las zonas opcionales (fichas y contadores), que en el tapete no
// tienen casilla: solo el nombre junto a la zona de combate.
const OptionalLabel = ({
  id,
  label,
  children,
}: {
  id: BoardZoneId;
  label: string;
  children?: ReactNode;
}) => (
  <div
    data-zone={id}
    className="relative flex flex-col items-center justify-center text-center font-label uppercase leading-tight text-white/45"
  >
    {children ? (
      <div className="absolute inset-0 z-[17] grid place-items-center">
        {children}
      </div>
    ) : null}
    <span className="text-[6px] tracking-[0.06em] sm:text-[9px] lg:text-[10px]">
      {label}
    </span>
    <span className="hidden text-[8px] tracking-[0.06em] text-white/30 sm:block">
      Opcional
    </span>
  </div>
);

// Un lado del tablero. El rival es el mismo tapete girado 180°: sus filas y
// columnas van en orden inverso, pero los rótulos se dejan legibles.
export const BoardSide = ({
  side,
  highlight,
  pointerZone,
  contents,
}: Props) => {
  const isOwn = side === "own";
  const indexes = Array.from({ length: FIELD_SLOTS }, (_, index) =>
    isOwn ? index : FIELD_SLOTS - 1 - index,
  );

  const slot = (
    zone: BoardZone,
    options: {
      shape?: "card" | "tab" | "wide";
      label?: string;
      className?: string;
    } = {},
  ) => {
    const id = zoneId(side, zone);
    return (
      <BoardSlot
        key={id}
        id={id}
        label={options.label}
        shape={options.shape}
        open={isOwn ? "bottom" : "top"}
        highlighted={highlight.has(id)}
        pointer={pointerZone === id}
        className={options.className}
      >
        {contents[id]}
      </BoardSlot>
    );
  };

  const combatRow = (
    <div className={clsx(rowClassName, "relative")}>
      <OptionalLabel
        id={zoneId(side, isOwn ? "tokens" : "counters")}
        label={isOwn ? ZONE_LABELS.tokens : ZONE_LABELS.counters}
      >
        {contents[zoneId(side, isOwn ? "tokens" : "counters")]}
      </OptionalLabel>
      {indexes.map((index) => slot(`combat-${index}`, { shape: "tab" }))}
      <OptionalLabel
        id={zoneId(side, isOwn ? "counters" : "tokens")}
        label={isOwn ? ZONE_LABELS.counters : ZONE_LABELS.tokens}
      >
        {contents[zoneId(side, isOwn ? "counters" : "tokens")]}
      </OptionalLabel>
      <RowLegend edge={isOwn ? "top" : "bottom"}>Zona de combate</RowLegend>
    </div>
  );

  const fieldRow = (
    <div className={clsx(rowClassName, "relative")}>
      {slot(isOwn ? "halo" : "graveyard", {
        label: isOwn ? ZONE_LABELS.halo : ZONE_LABELS.graveyard,
      })}
      {indexes.map((index) => slot(`field-${index}`))}
      {slot(isOwn ? "graveyard" : "halo", {
        label: isOwn ? ZONE_LABELS.graveyard : ZONE_LABELS.halo,
      })}
      <RowLegend edge={isOwn ? "bottom" : "top"}>Zona de campo</RowLegend>
    </div>
  );

  // Fila de mazos y almas. La del rival se oculta solo en móviles muy bajos,
  // donde no cabría junto al cuadro de texto.
  const backRow = (
    <div className={clsx(rowClassName, !isOwn && "hidden sm:grid [@media(min-height:600px)]:grid")}>
      {isOwn ? (
        <>
          {slot("limboDeck", { label: ZONE_LABELS.limboDeck })}
          {slot("soulDeck", { label: ZONE_LABELS.soulDeck })}
          {slot("souls", {
            shape: "wide",
            label: ZONE_LABELS.souls,
            className: "col-span-5",
          })}
          {slot("mainDeck", { label: ZONE_LABELS.mainDeck })}
        </>
      ) : (
        <>
          {slot("mainDeck", { label: ZONE_LABELS.mainDeck })}
          {slot("souls", {
            shape: "wide",
            label: ZONE_LABELS.souls,
            className: "col-span-5",
          })}
          {slot("soulDeck", { label: ZONE_LABELS.soulDeck })}
          {slot("limboDeck", { label: ZONE_LABELS.limboDeck })}
        </>
      )}
    </div>
  );

  return (
    <div
      role="group"
      aria-label={isOwn ? "Tu lado del tablero" : "Lado del rival"}
      className="flex flex-col gap-1.5 sm:gap-2.5 lg:gap-3"
    >
      {isOwn ? (
        <>
          {combatRow}
          {fieldRow}
          {backRow}
        </>
      ) : (
        <>
          {backRow}
          {fieldRow}
          {combatRow}
        </>
      )}
    </div>
  );
};
