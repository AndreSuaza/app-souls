import type { BoardSide, BoardZoneId } from "../board/board-zones";
import type { TutorialCardKey } from "./tutorial-cards";

// Lugar donde puede estar una carta: una zona del tablero o una mano.
export type CardPlace = BoardZoneId | "own:hand" | "rival:hand";

export type DeckKind = "main" | "soul" | "limbo";

export type CardState = {
  id: string;
  card: TutorialCardKey;
  place: CardPlace;
  faceDown: boolean;
  // Girada: un alma ya pagada.
  turned: boolean;
  // Daño recibido este turno; se limpia en la fase final.
  damage: number;
  // Zona desde la que aparece la primera vez, para animar el robo.
  from?: CardPlace;
};

export type BoardSnapshot = {
  cards: CardState[];
  decks: Record<BoardSide, Record<DeckKind, number>>;
  dice: Record<BoardSide, number> | null;
  attacker: BoardSide | null;
};

// Cambios que un paso aplica sobre el estado del paso anterior.
export type StepOp =
  | {
      type: "spawn";
      id: string;
      card: TutorialCardKey;
      to: CardPlace;
      from?: CardPlace;
      faceDown?: boolean;
    }
  | { type: "move"; id: string; to: CardPlace; faceDown?: boolean }
  | { type: "turn"; id: string; turned: boolean }
  | { type: "damage"; id: string; value: number }
  | { type: "remove"; id: string }
  | { type: "deck"; side: BoardSide; deck: DeckKind; delta: number }
  | { type: "dice"; value: Record<BoardSide, number> | null }
  | { type: "attacker"; side: BoardSide };

export type TutorialStep = {
  text: string;
  highlight?: CardPlace[];
  // Rotula de quién es cada mitad de la mesa.
  sides?: boolean;
  // Lista corta que el cuadro muestra bajo el texto.
  list?: string[];
  // Cartas de la mano marcadas como elegidas, por ejemplo para devolverlas.
  select?: { cards: TutorialCardKey[]; label: string };
  // Mantiene la mano a la vista aunque el paso resalte otra zona.
  hand?: boolean;
  // Lado al que se acerca la cámara; sin valor se ve el tablero completo.
  camera?: BoardSide;
  // Carta de la que se habla: se muestra ampliada junto al texto.
  focus?: TutorialCardKey;
  ops?: StepOp[];
  // Lo que dice cada jugador en este paso, por ejemplo "Paso".
  say?: Partial<Record<BoardSide, string>>;
};

export type TutorialChapter = {
  id: string;
  title: string;
  steps: TutorialStep[];
};

// Paso ya resuelto: con su capítulo y el estado completo del tablero.
export type TimelineEntry = {
  chapterIndex: number;
  stepIndex: number;
  step: TutorialStep;
  snapshot: BoardSnapshot;
};
