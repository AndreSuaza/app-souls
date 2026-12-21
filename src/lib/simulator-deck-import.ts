import { prisma } from "@/lib/prisma";
import {
  accessibleCardWhere,
  cardKeyCandidates,
  cardLookupWhere,
  loadPublicFallback,
  type CardAccessSource,
} from "@/lib/card-access";
import { saveUserDeck } from "@/lib/deck-management";
import type { SimulatorTokenPayload } from "@/lib/simulator-token";
import {
  ENCODED_SECTION_SEPARATOR,
  normalizeEncodedDecklist,
  parseEncodedDeckSegment,
  serializeEncodedDeckSegment,
  type ParsedDecklistEntry,
} from "@/utils/decklist";

export type SimulatorDeckImportResult =
  | { success: true; deckId: string; created: boolean }
  | { success: false; message: string; status: number };

const cardSelect = {
  id: true,
  idd: true,
  code: true,
  access: true,
  baseCardId: true,
  imageUrl: true,
  status: true,
} as const;

const splitSegments = (decklist: string | null | undefined) =>
  normalizeEncodedDecklist(decklist ?? "")
    .split(ENCODED_SECTION_SEPARATOR)
    .map((segment) => parseEncodedDeckSegment(segment));

const findCard = (key: string, cards: CardAccessSource[]) => {
  const candidates = cardKeyCandidates(key);
  return (
    cards.find((card) => candidates.includes(card.id)) ??
    cards.find((card) => candidates.includes(card.code)) ??
    cards.find((card) => candidates.includes(card.idd))
  );
};

// Junta las copias cuando una variante y su carta base quedan en la misma lista.
const mergeEntries = (entries: ParsedDecklistEntry[]) => {
  const merged = new Map<string, number>();
  entries.forEach((entry) => {
    merged.set(entry.key, (merged.get(entry.key) ?? 0) + entry.count);
  });
  return Array.from(merged, ([code, count]) => ({ code, count }));
};

// Forma comparable de una lista: mismas cartas y cantidades sin importar el orden.
const canonicalDecklist = (decklist: string | null | undefined) =>
  splitSegments(decklist)
    .map((segment) =>
      mergeEntries(segment)
        .map((entry) => `${entry.code}:${entry.count}`)
        .sort()
        .join(";"),
    )
    .join("|")
    .replace(/\|+$/, "");

// Cambia las variantes que el jugador no tiene por su carta base pública,
// igual que hace el resto del sitio al mostrarle una carta exclusiva ajena.
const adaptDecklistForUser = async (
  mainDecklist: string,
  tokenDecklist: string | null,
  userId: string,
) => {
  const mainSegments = splitSegments(mainDecklist);
  const tokenSegments = tokenDecklist ? splitSegments(tokenDecklist) : [];
  const keys = Array.from(
    new Set(
      [...mainSegments, ...tokenSegments].flat().map((entry) => entry.key),
    ),
  );
  if (keys.length === 0) return { main: "", token: "" };

  const cards = await prisma.card.findMany({
    where: cardLookupWhere(keys),
    select: cardSelect,
  });
  const accessible = await prisma.card.findMany({
    where: {
      AND: [
        { id: { in: cards.map((card) => card.id) } },
        accessibleCardWhere(userId),
      ],
    },
    select: { id: true },
  });
  const accessibleIds = new Set(accessible.map((card) => card.id));

  const replacements = new Map<string, string>();
  await Promise.all(
    keys.map(async (key) => {
      const card = findCard(key, cards);
      if (!card || accessibleIds.has(card.id)) return;
      const fallback = await loadPublicFallback(card);
      if (fallback && fallback.id !== card.id) {
        replacements.set(key, fallback.code);
      }
    }),
  );

  const serialize = (segments: ParsedDecklistEntry[][]) =>
    segments
      .map((segment) =>
        serializeEncodedDeckSegment(
          mergeEntries(
            segment.map((entry) => ({
              ...entry,
              key: replacements.get(entry.key) ?? entry.key,
            })),
          ),
        ),
      )
      .join(ENCODED_SECTION_SEPARATOR);

  return { main: serialize(mainSegments), token: serialize(tokenSegments) };
};

// Deja listo para jugar un mazo pedido desde el botón "Juégalo" de la web.
// Si es del jugador se usa tal cual; si es de otro, se guarda una copia
// privada con el mismo nombre y descripción, sin duplicar una copia previa.
export const importDeckForSimulator = async (
  session: SimulatorTokenPayload,
  deckId: string,
): Promise<SimulatorDeckImportResult> => {
  if (!/^[a-f\d]{24}$/i.test(deckId)) {
    return { success: false, message: "Mazo invalido.", status: 400 };
  }

  const source = await prisma.deck.findUnique({
    where: { id: deckId },
    select: {
      id: true,
      userId: true,
      name: true,
      description: true,
      archetypeId: true,
      imagen: true,
      cards: true,
      tokenCards: true,
      cardsNumber: true,
      tokenCardsNumber: true,
      visible: true,
    },
  });

  if (!source) {
    return { success: false, message: "No se encontro el mazo.", status: 404 };
  }

  if (source.userId === session.userId) {
    return { success: true, deckId: source.id, created: false };
  }

  if (!source.visible) {
    return { success: false, message: "Este mazo es privado.", status: 403 };
  }

  const adapted = await adaptDecklistForUser(
    source.cards,
    source.tokenCards,
    session.userId,
  );

  const ownDecks = await prisma.deck.findMany({
    where: {
      userId: session.userId,
      AND: [{ OR: [{ isAdminDeck: false }, { isAdminDeck: { isSet: false } }] }],
    },
    select: { id: true, cards: true, tokenCards: true },
    orderBy: { updatedAt: "desc" },
  });
  const wantedMain = canonicalDecklist(adapted.main);
  const wantedToken = canonicalDecklist(adapted.token);
  const existing = ownDecks.find(
    (deck) =>
      canonicalDecklist(deck.cards) === wantedMain &&
      canonicalDecklist(deck.tokenCards) === wantedToken,
  );
  if (existing) {
    return { success: true, deckId: existing.id, created: false };
  }

  const saved = await saveUserDeck(
    {
      name: source.name,
      description: source.description ?? "",
      archetypesId: source.archetypeId,
      visible: false,
      // El cambio de variantes por su base no altera las cantidades.
      cardsNumber: source.cardsNumber,
      deckList: adapted.main,
      tokenCardsNumber: source.tokenCardsNumber ?? 0,
      tokenDeckList: adapted.token,
      imgDeck: source.imagen,
    },
    { idd: session.userId, role: session.role },
  );

  if (!saved.success || !saved.deckId) {
    return {
      success: false,
      message: saved.message ?? "No se pudo guardar el mazo.",
      status: 400,
    };
  }

  return { success: true, deckId: saved.deckId, created: true };
};
