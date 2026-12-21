export interface DeckUser {
  nickname: string | null;
  name?: string | null;
  lastname?: string | null;
  image?: string | null;
}

export interface DeckArchetype {
  id: string;
  name: string | null;
}

export interface DeckTournamentInfo {
  id: string;
  status: string;
  finishedAt?: string | null;
  typeTournamentName?: string | null;
}

// Opcion reutilizable para selects/filtros por arquetipo.
export interface ArchetypeOption {
  id: string;
  name: string | null;
}

export interface Deck {
  id: string;
  name: string;
  description?: string | null;
  imagen: string;
  cards: string;
  tokenCards?: string | null;
  cardsNumber?: number;
  tokenCardsNumber?: number | null;
  likesCount: number;
  createdAt: Date | string;
  visible?: boolean;
  isAdminDeck?: boolean | null;
  tournamentId?: string | null;
  userId?: string;
  user: DeckUser;
  archetype: DeckArchetype;
  tournament?: DeckTournamentInfo | null;
}

export interface DeckPagination {
  totalCount: number;
  totalPages: number;
  currentPage: number;
  perPage: number;
}

export interface DeckFilteredResult extends DeckPagination {
  decks: Deck[];
  likedDeckIds: string[];
}

export interface AdminDeckListItem {
  id: string;
  name: string;
  cardsNumber: number;
  createdAt: string;
  archetypeName?: string | null;
  authorName?: string | null;
  userNickname?: string | null;
}
