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

const toNumbers = ({ start, size }: FreeBlock) =>
  Array.from({ length: size }, (_, index) => formatCardNumber(start + index));

// Usa los huecos más grandes para repartir los números en los menos rangos
// posibles. El último sale del hueco más pequeño donde quepa lo que falta, para
// no partir uno grande sin necesidad.
const combineBlocks = (blocks: FreeBlock[], quantity: number) => {
  const bySize = [...blocks].sort((a, b) => b.size - a.size);
  const chosen: FreeBlock[] = [];
  let missing = quantity;

  while (missing > 0 && bySize.length > 0) {
    const tightest = bySize.findLastIndex((block) => block.size >= missing);
    const [block] = bySize.splice(Math.max(0, tightest), 1);
    const size = Math.min(block.size, missing);
    chosen.push({ start: block.start, size });
    missing -= size;
  }

  return chosen.sort((a, b) => a.start - b.start);
};

/**
 * Busca `quantity` números libres. Si caben seguidos, elige el bloque al azar;
 * si no, combina varios huecos. `ranges` trae un grupo por cada tramo
 * consecutivo y queda vacío cuando no hay suficientes números libres.
 */
export const findAvailableCardNumbers = (
  idds: string[],
  quantity: number,
  random: () => number = Math.random,
) => {
  const blocks = findFreeBlocks(idds);
  const totalFree = blocks.reduce((total, block) => total + block.size, 0);
  if (quantity > totalFree) return { ranges: [], totalFree };

  const starts = blocks.flatMap((block) =>
    Array.from(
      { length: Math.max(0, block.size - quantity + 1) },
      (_, index) => block.start + index,
    ),
  );
  const chosen =
    starts.length > 0
      ? [{ start: starts[Math.floor(random() * starts.length)], size: quantity }]
      : combineBlocks(blocks, quantity);

  return { ranges: chosen.map(toNumbers), totalFree };
};
