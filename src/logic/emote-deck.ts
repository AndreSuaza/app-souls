export const EMOTE_DECK_SIZE = 6;

// Los elegibles llegan en orden de adquisición, seguidos de los públicos por fecha de creación.
export function resolveEmoteDeck(saved: readonly string[], eligible: readonly string[]) {
  const allowed = new Set(eligible);
  return [...new Set([...saved.filter((id) => allowed.has(id)), ...eligible])].slice(0, EMOTE_DECK_SIZE);
}
