type DeckAccess = {
  userId: string;
  visible: boolean;
  isAdminDeck?: boolean | null;
  tournamentId?: string | null;
  tournament?: { storeId?: string | null } | null;
};

type Viewer =
  | { idd?: string | null; role?: string | null; storeId?: string | null }
  | null
  | undefined;

export function canViewDeck(deck: DeckAccess, viewer: Viewer) {
  // Los mazos oficiales se guardan como no visibles, pero las noticias los muestran.
  if (deck.visible || deck.isAdminDeck) return true;
  if (!viewer?.idd) return false;
  if (deck.userId === viewer.idd) return true;

  // admin y store ven mazos privados solo si están asociados a un torneo. Para
  // store, además, el torneo debe ser de su misma tienda.
  if (!deck.tournamentId) return false;
  if (viewer.role === "admin") return true;
  return (
    viewer.role === "store" &&
    Boolean(viewer.storeId) &&
    deck.tournament?.storeId === viewer.storeId
  );
}
