export const MIN_CARD_NUMBER = 1;
export const MAX_CARD_NUMBER = 9999;

const NUMBER_LENGTH = 4;

export const formatCardNumber = (value: number) =>
  String(value).padStart(NUMBER_LENGTH, "0");

// Acepta variantes como "7012-AA" y números guardados sin ceros ("700"),
// para no ofrecer como libre una numeración que ya está en uso.
const parseCardNumber = (idd: string) => {
  const match = idd.trim().match(/^\d{1,4}/);
  return match ? Number.parseInt(match[0], 10) : null;
};

type FreeBlock = { start: number; size: number };

const findFreeBlocks = (idds: string[]) => {
  const used = new Set(idds.map(parseCardNumber));
  const blocks: FreeBlock[] = [];
  let start = MIN_CARD_NUMBER;

  for (let value = MIN_CARD_NUMBER; value <= MAX_CARD_NUMBER + 1; value += 1) {
    if (value <= MAX_CARD_NUMBER && !used.has(value)) continue;
    if (value > start) blocks.push({ start, size: value - start });
    start = value + 1;
  }

  return blocks;
};

/**
 * Busca `quantity` números consecutivos libres y elige al azar entre todos los
 * inicios posibles. Sin un bloque suficiente devuelve `numbers` vacío.
 */
export const findAvailableCardNumbers = (
  idds: string[],
  quantity: number,
  random: () => number = Math.random,
) => {
  const blocks = findFreeBlocks(idds);
  const largestBlock = Math.max(0, ...blocks.map((block) => block.size));
  const starts = blocks.flatMap((block) =>
    Array.from(
      { length: Math.max(0, block.size - quantity + 1) },
      (_, index) => block.start + index,
    ),
  );

  if (starts.length === 0) return { numbers: [], largestBlock };

  const start = starts[Math.floor(random() * starts.length)];
  return {
    numbers: Array.from({ length: quantity }, (_, index) =>
      formatCardNumber(start + index),
    ),
    largestBlock,
  };
};
