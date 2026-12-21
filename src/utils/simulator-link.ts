// Enlace que abre el lobby del simulador con un mazo seleccionado.
export const buildPlayDeckUrl = (simulatorUrl: string, deckId: string) =>
  `${simulatorUrl}/?mazo=${encodeURIComponent(deckId)}`;
