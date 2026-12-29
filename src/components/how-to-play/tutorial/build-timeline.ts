import type {
  BoardSnapshot,
  StepOp,
  TimelineEntry,
  TutorialChapter,
} from "./tutorial-types";

const INITIAL_SNAPSHOT: BoardSnapshot = {
  cards: [],
  decks: {
    own: { main: 40, soul: 6, limbo: 6 },
    rival: { main: 40, soul: 6, limbo: 6 },
  },
  dice: null,
  attacker: null,
};

const applyOp = (snapshot: BoardSnapshot, op: StepOp): BoardSnapshot => {
  switch (op.type) {
    case "spawn":
      return {
        ...snapshot,
        cards: [
          ...snapshot.cards,
          {
            id: op.id,
            card: op.card,
            place: op.to,
            from: op.from,
            faceDown: op.faceDown ?? false,
            turned: false,
            damage: 0,
          },
        ],
      };
    case "move": {
      const moving = snapshot.cards.find((card) => card.id === op.id);
      if (!moving) return snapshot;
      // La carta movida pasa al final: así queda encima de las que ya había
      // en una pila (por ejemplo el cementerio) y se la ve llegar.
      return {
        ...snapshot,
        cards: [
          ...snapshot.cards.filter((card) => card.id !== op.id),
          {
            ...moving,
            place: op.to,
            // Una carta que sale de la mano entra al tablero desde el
            // borde de su jugador, porque las manos no se dibujan.
            from: moving.place.endsWith(":hand") ? moving.place : moving.from,
            faceDown: op.faceDown ?? moving.faceDown,
            turned: false,
          },
        ],
      };
    }
    case "turn":
      return {
        ...snapshot,
        cards: snapshot.cards.map((card) =>
          card.id === op.id ? { ...card, turned: op.turned } : card,
        ),
      };
    case "damage":
      return {
        ...snapshot,
        cards: snapshot.cards.map((card) =>
          card.id === op.id ? { ...card, damage: op.value } : card,
        ),
      };
    case "remove":
      return {
        ...snapshot,
        cards: snapshot.cards.filter((card) => card.id !== op.id),
      };
    case "deck":
      return {
        ...snapshot,
        decks: {
          ...snapshot.decks,
          [op.side]: {
            ...snapshot.decks[op.side],
            [op.deck]: snapshot.decks[op.side][op.deck] + op.delta,
          },
        },
      };
    case "dice":
      return { ...snapshot, dice: op.value };
    case "attacker":
      return { ...snapshot, attacker: op.side };
  }
};

// Resuelve el estado del tablero en cada paso acumulando los cambios desde
// el inicio. Así se puede saltar a cualquier paso sin recorrer los previos.
export const buildTimeline = (chapters: TutorialChapter[]): TimelineEntry[] => {
  const timeline: TimelineEntry[] = [];
  let snapshot = INITIAL_SNAPSHOT;

  chapters.forEach((chapter, chapterIndex) => {
    chapter.steps.forEach((step, stepIndex) => {
      // El origen de una carta solo vale en el paso en que se mueve. Si se
      // conservara, al reaparecer la mano todas volverían a salir del mazo.
      const settled: BoardSnapshot = snapshot.cards.some((card) => card.from)
        ? {
            ...snapshot,
            cards: snapshot.cards.map((card) =>
              card.from ? { ...card, from: undefined } : card,
            ),
          }
        : snapshot;
      snapshot = (step.ops ?? []).reduce(applyOp, settled);
      timeline.push({ chapterIndex, stepIndex, step, snapshot });
    });
  });

  return timeline;
};
