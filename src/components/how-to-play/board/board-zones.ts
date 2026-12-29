// Zonas del tablero físico. El identificador completo es `lado:zona`
// (por ejemplo "own:field-2") y es el que usa el tutorial para resaltar
// una zona o colocar una carta en ella.
export type BoardSide = "own" | "rival";

export type BoardZone =
  | "mainDeck"
  | "soulDeck"
  | "limboDeck"
  | "souls"
  | "halo"
  | "graveyard"
  | "tokens"
  | "counters"
  | `field-${number}`
  | `combat-${number}`;

export type BoardZoneId = `${BoardSide}:${BoardZone}` | "spells";

export const FIELD_SLOTS = 6;

export const zoneId = (side: BoardSide, zone: BoardZone): BoardZoneId =>
  `${side}:${zone}`;

export const ZONE_LABELS: Record<
  Exclude<BoardZone, `field-${number}` | `combat-${number}`>,
  string
> = {
  mainDeck: "Mazo principal",
  soulDeck: "Mazo de almas",
  limboDeck: "Mazo limbo",
  souls: "Zona de almas",
  halo: "Halo",
  graveyard: "Cementerio",
  tokens: "Fichas",
  counters: "Contadores",
};
