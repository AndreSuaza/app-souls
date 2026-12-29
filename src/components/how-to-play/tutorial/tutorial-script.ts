import type { StepOp, TutorialChapter } from "./tutorial-types";
import type { TutorialCardKey } from "./tutorial-cards";

// Guion del tutorial. Cada paso describe qué cambia en la mesa respecto al
// anterior; el texto es lo que lee la persona antes de pulsar «Siguiente».

const drawOwn = (id: string, card: TutorialCardKey): StepOp[] => [
  { type: "spawn", id, card, to: "own:hand", from: "own:mainDeck" },
  { type: "deck", side: "own", deck: "main", delta: -1 },
];

const drawRival = (id: string, card: TutorialCardKey): StepOp[] => [
  {
    type: "spawn",
    id,
    card,
    to: "rival:hand",
    from: "rival:mainDeck",
    faceDown: true,
  },
  { type: "deck", side: "rival", deck: "main", delta: -1 },
];

export const TUTORIAL_CHAPTERS: TutorialChapter[] = [
  {
    id: "la-mesa",
    title: "La mesa",
    steps: [
      {
        text: "Este es el tablero de Souls In Xtinction. Cada jugador tiene su lado: el tuyo es el de abajo y el de tu rival, el de arriba.",
        sides: true,
      },
      {
        text: "Tu mazo principal tiene 40 cartas: unidades, conjuros, armas y entes. De aquí robas durante la partida.",
        highlight: ["own:mainDeck"],
        camera: "own",
      },
      {
        text: "Tu mazo de almas tiene exactamente 6 almas. Son tu recurso: con ellas pagas el coste de las cartas que juegas.",
        highlight: ["own:soulDeck"],
        focus: "alma",
        camera: "own",
      },
      {
        text: "El mazo limbo es opcional: hasta 6 cartas especiales, de borde dorado, que van boca arriba porque son públicas. También se juegan pagando su coste.",
        highlight: ["own:limboDeck"],
        camera: "own",
      },
    ],
  },
  {
    id: "inicio",
    title: "Quién empieza",
    steps: [
      {
        text: "Para decidir quién empieza, cada jugador lanza un dado.",
        highlight: ["spells"],
        ops: [{ type: "dice", value: { own: 5, rival: 2 } }],
      },
      {
        text: "Sacaste el número más alto: recibes la ficha de ataque. En este turno tú eres el Atacante y tu rival, el Defensor.",
        highlight: ["own:tokens"],
        ops: [{ type: "attacker", side: "own" }],
      },
    ],
  },
  {
    id: "mano-inicial",
    title: "Mano inicial",
    steps: [
      {
        text: "Cada jugador roba 6 cartas de su mazo principal. Esa es su mano inicial.",
        highlight: ["own:hand"],
        ops: [
          { type: "dice", value: null },
          ...drawOwn("o1", "miztli"),
          ...drawOwn("o2", "equilibrio"),
          ...drawOwn("o3", "pastel"),
          ...drawOwn("o4", "altar"),
          ...drawOwn("o5", "nahua"),
          ...drawOwn("o6", "cuchilla"),
          ...drawRival("r1", "coatl"),
          ...drawRival("r2", "pastel"),
          ...drawRival("r3", "nahua"),
          ...drawRival("r4", "tzali"),
          ...drawRival("r5", "cuchilla"),
          ...drawRival("r6", "acatl"),
        ],
      },
      {
        text: "Si tu mano no te convence, puedes cambiarla una sola vez. Eliges las cartas que no quieres: aquí, Altar de Tezcatlipoca.",
        highlight: ["own:hand"],
        focus: "altar",
        select: { cards: ["altar"], label: "Al mazo" },
      },
      {
        text: "La carta vuelve a tu mazo principal y lo barajas.",
        highlight: ["own:mainDeck"],
        // La mano sigue a la vista: así se ve que solo se va la carta elegida.
        hand: true,
        ops: [
          { type: "move", id: "o4", to: "own:mainDeck", faceDown: true },
          { type: "deck", side: "own", deck: "main", delta: 1 },
        ],
      },
      {
        text: "Robas la misma cantidad que devolviste: una carta. Vuelves a tener 6 en la mano.",
        highlight: ["own:hand"],
        focus: "tzali",
        ops: [{ type: "remove", id: "o4" }, ...drawOwn("o7", "tzali")],
      },
    ],
  },
  {
    id: "fase-de-almas",
    title: "Fase de almas",
    steps: [
      {
        text: "Cada turno empieza con la fase de almas: todas las almas vuelven a estar disponibles y cada jugador pone 1 alma nueva de su mazo de almas en su zona de almas.",
        highlight: ["own:souls", "rival:souls"],
        ops: [
          {
            type: "spawn",
            id: "os1",
            card: "alma",
            to: "own:souls",
            from: "own:soulDeck",
          },
          { type: "deck", side: "own", deck: "soul", delta: -1 },
          {
            type: "spawn",
            id: "rs1",
            card: "alma",
            to: "rival:souls",
            from: "rival:soulDeck",
          },
          { type: "deck", side: "rival", deck: "soul", delta: -1 },
        ],
      },
    ],
  },
  {
    id: "fase-de-robo",
    title: "Fase de robo",
    steps: [
      {
        text: "En la fase de robo, cada jugador roba 1 carta de su mazo principal.",
        highlight: ["own:hand"],
        ops: [...drawOwn("o8", "acatl"), ...drawRival("r7", "miztli")],
      },
    ],
  },
  {
    id: "fase-de-accion",
    title: "Fase de acción",
    steps: [
      {
        text: "En la fase de acción se juega la partida. Empieza quien tiene la ficha de ataque y los jugadores se van turnando: cuando te toca, haces una acción o pasas.",
      },
      {
        text: "En tu momento puedes hacer una de tres acciones, o pasar. Declarar combate solo lo puede hacer el Atacante, una vez por turno. Cuando los dos jugadores pasan seguido, la fase termina.",
        list: [
          "Jugar una carta",
          "Declarar combate",
          "Activar un efecto",
          "Pasar",
        ],
      },
    ],
  },
  {
    id: "jugar-una-carta",
    title: "Jugar una carta",
    steps: [
      {
        text: "Vas a jugar a Nahua, Devota. Arriba a la derecha está su coste: 1 alma. Abajo, su fuerza y su defensa: 1 y 1.",
        highlight: ["own:hand"],
        focus: "nahua",
      },
      {
        text: "Para pagarla giras 1 alma: queda usada hasta el próximo turno.",
        highlight: ["own:souls"],
        focus: "nahua",
        ops: [{ type: "turn", id: "os1", turned: true }],
      },
      {
        text: "Nahua entra a tu zona de campo. Hiciste tu acción, así que ahora le toca a tu rival.",
        highlight: ["own:field-0"],
        focus: "nahua",
        ops: [{ type: "move", id: "o5", to: "own:field-0" }],
      },
      {
        text: "Tu rival gira su alma y juega a Coatl, Sacerdote: fuerza 1 y defensa 2. Te vuelve a tocar a ti.",
        highlight: ["rival:field-5"],
        focus: "coatl",
        ops: [
          { type: "turn", id: "rs1", turned: true },
          { type: "move", id: "r1", to: "rival:field-5", faceDown: false },
        ],
      },
    ],
  },
  {
    id: "combate",
    title: "Combate",
    steps: [
      {
        text: "Declaras combate. Paso de ataque: subes a Nahua de tu zona de campo a tu zona de combate. Va a atacar las vidas de tu rival; cada jugador empieza con 6.",
        highlight: ["own:combat-0"],
        ops: [{ type: "move", id: "o5", to: "own:combat-0" }],
      },
      {
        text: "Paso de bloqueo: tu rival decide si bloquea. Pone a Coatl frente a Nahua. Una unidad solo puede ser bloqueada por una unidad; si nadie bloqueara, perdería 1 vida, la fuerza de Nahua.",
        highlight: ["rival:combat-5"],
        ops: [{ type: "move", id: "r1", to: "rival:combat-5" }],
      },
      {
        text: "Paso de juego rápido: aquí se pueden jugar conjuros para cambiar el combate. Primero decide el Atacante y luego el Defensor. Esta vez ninguno juega nada.",
        highlight: ["spells"],
        say: { own: "Nada", rival: "Nada" },
      },
      {
        text: "Paso de daños: las unidades se golpean a la vez, cada una con su fuerza contra la defensa de la otra. Las dos tienen fuerza 1, así que cada una recibe 1 de daño.",
        highlight: ["own:combat-0", "rival:combat-5"],
        ops: [
          { type: "damage", id: "o5", value: 1 },
          { type: "damage", id: "r1", value: 1 },
        ],
      },
      {
        text: "Nahua tenía defensa 1 y recibió 1: es destruida y va a tu cementerio.",
        highlight: ["own:graveyard"],
        ops: [
          { type: "damage", id: "o5", value: 0 },
          { type: "move", id: "o5", to: "own:graveyard" },
        ],
      },
      {
        text: "Coatl tenía defensa 2 y recibió 1 de daño: sobrevive, pero queda herida. Termina el combate y vuelve a su zona de campo.",
        highlight: ["rival:field-5"],
        focus: "coatl",
        ops: [{ type: "move", id: "r1", to: "rival:field-5" }],
      },
    ],
  },
  {
    id: "despues-del-combate",
    title: "Después del combate",
    steps: [
      {
        text: "La fase de acción continúa. Tras el combate le toca al jugador que bloqueó: tu rival no tiene almas disponibles y pasa.",
        say: { rival: "Paso" },
      },
      {
        text: "Te toca. No te quedan almas, pero Equilibrio de Almas es un conjuro de coste 0: se juega gratis. Lo pones en la zona de conjuros y eliges a Coatl.",
        highlight: ["spells"],
        focus: "equilibrio",
        ops: [{ type: "move", id: "o2", to: "spells" }],
      },
      {
        text: "El conjuro inflige 2 daños a Coatl. Ya tenía 1 del combate: suma 3, más que su defensa de 2.",
        highlight: ["rival:field-5"],
        focus: "coatl",
        ops: [{ type: "damage", id: "r1", value: 3 }],
      },
      {
        text: "Coatl es destruida y va al cementerio de tu rival. El conjuro, ya resuelto, va al tuyo.",
        highlight: ["rival:graveyard", "own:graveyard"],
        ops: [
          { type: "damage", id: "r1", value: 0 },
          { type: "move", id: "r1", to: "rival:graveyard" },
          { type: "move", id: "o2", to: "own:graveyard" },
        ],
      },
      {
        text: "Tu rival pasa y tú también. Cuando los dos jugadores pasan seguido, se acaba la fase de acción.",
        say: { rival: "Paso", own: "Paso" },
      },
    ],
  },
  {
    id: "fin-del-turno",
    title: "Fin del turno",
    steps: [
      {
        text: "Fase final: las unidades heridas que sigan en el campo recuperan su defensa y la ficha de ataque pasa a tu rival. En el próximo turno él será el Atacante.",
        highlight: ["rival:tokens"],
        ops: [{ type: "attacker", side: "rival" }],
      },
      {
        text: "El nuevo turno empieza otra vez por la fase de almas: tus almas vuelven a estar disponibles y pones una más. Gana quien deje a su rival sin vidas.",
        highlight: ["own:souls", "rival:souls"],
        ops: [
          { type: "turn", id: "os1", turned: false },
          { type: "turn", id: "rs1", turned: false },
          {
            type: "spawn",
            id: "os2",
            card: "alma",
            to: "own:souls",
            from: "own:soulDeck",
          },
          { type: "deck", side: "own", deck: "soul", delta: -1 },
          {
            type: "spawn",
            id: "rs2",
            card: "alma",
            to: "rival:souls",
            from: "rival:soulDeck",
          },
          { type: "deck", side: "rival", deck: "soul", delta: -1 },
        ],
      },
      {
        text: "Ya conoces lo esencial: preparar la mesa, las fases del turno, jugar cartas y combatir. Lo que sigue es jugar.",
      },
    ],
  },
];
