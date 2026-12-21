"use client";

import { useEffect, useState, useCallback, useRef, useMemo } from "react";
import clsx from "clsx";
import { OptionsDeckCreator } from "./OptionsDeckCreator";
import { Decklist } from "@/interfaces/decklist.interface";
import { CardFinder } from "../card-finder/CardFinder";
import { ShowDeck } from "./ShowDeck";
import { CardDetail } from "../card-detail/CardDetail";
import { getCardsByFiltersAction, getPaginatedCards } from "@/actions";
import type {
  PaginationFilters,
  Card,
  ArchetypeOption,
  Deck,
} from "@/interfaces";
import { useUIStore } from "@/store";
import { splitMainAndLimboDeck } from "@/utils/deck-sections";
import { sortDecklistByTypeOrder } from "@/utils/deck-type-order";
import { tokenCopyKey, uniqueTokenEntries } from "@/logic/token-deck";

interface Propertie {
  id: string;
  name: string;
}

interface Properties {
  products: Propertie[];
  types: Propertie[];
  archetypes: Propertie[];
  keywords: Propertie[];
  rarities: Propertie[];
}

interface Props {
  cards: Card[];
  propertiesCards: Properties;
  totalPages: number;
  totalCards?: number;
  perPage?: number;
  mainDeck?: Decklist[];
  sideDeck?: Decklist[];
  tokenDeck?: Decklist[];
  className?: string;
  initialFilters?: PaginationFilters;
  initialPage?: number;
  hasSession?: boolean;
  // Dirección del simulador; con ella el laboratorio muestra "Juégalo".
  simulatorUrl?: string;
  archetypes?: ArchetypeOption[];
  deckId?: string;
  deckData?: Deck | null;
  isOwnerDeck?: boolean;
  canEditDeck?: boolean;
  canDeleteDeck?: boolean;
  disableDeckRules?: boolean;
  singleDeck?: boolean;
  singleDeckTitle?: string;
  showShareButton?: boolean;
  showUserDecksButton?: boolean;
  forcePrivateSave?: boolean;
  isAdminDeck?: boolean;
  skipDeckLimitCheck?: boolean;
  showSaveControls?: boolean;
  enableBulkAdd?: boolean;
  includeExclusive?: boolean;
}

const addCardLogic = (
  deckListSelected: Decklist[],
  cardfound: Decklist | undefined,
  cardSeleted: Card,
) => {
  if (cardfound) {
    if (cardfound.count < 2) {
      const updatedCards = deckListSelected.map((deck) =>
        deck.card.name === cardSeleted.name
          ? { card: deck.card, count: 2 }
          : deck,
      );
      return updatedCards;
    }
  } else {
    return [{ card: cardSeleted, count: 1 }, ...deckListSelected];
  }
};

const addCardLogicUnlimited = (
  deckListSelected: Decklist[],
  cardfound: Decklist | undefined,
  cardSeleted: Card,
) => {
  if (cardfound) {
    const updatedCards = deckListSelected.map((deck) =>
      deck.card.name === cardSeleted.name
        ? { card: deck.card, count: deck.count + 1 }
        : deck,
    );
    return updatedCards;
  }
  return [{ card: cardSeleted, count: 1 }, ...deckListSelected];
};

const dropCardLogic = (
  deckListSelected: Decklist[],
  cardfound: Decklist | undefined,
  cardSeleted: Card,
) => {
  if (cardfound && cardfound.count === 2) {
    const updatedCards = deckListSelected.map((deck) =>
      deck.card.name === cardSeleted.name
        ? { card: deck.card, count: 1 }
        : deck,
    );
    return updatedCards;
  } else {
    return deckListSelected.filter(
      (cardDeck) => cardDeck.card.name != cardSeleted.name,
    );
  }
};

const dropCardLogicUnlimited = (
  deckListSelected: Decklist[],
  cardfound: Decklist | undefined,
  cardSeleted: Card,
) => {
  if (!cardfound) return deckListSelected;
  if (cardfound.count > 1) {
    return deckListSelected.map((deck) =>
      deck.card.name === cardSeleted.name
        ? { card: deck.card, count: deck.count - 1 }
        : deck,
    );
  }
  return deckListSelected.filter(
    (cardDeck) => cardDeck.card.name !== cardSeleted.name,
  );
};

const addCardDecklist = (deckListSelected: Decklist[], cardSeleted: Card) => {
  const cardfound = deckListSelected.find(
    (cardDeck) => cardDeck.card.name == cardSeleted.name,
  );

  return addCardLogic(deckListSelected, cardfound, cardSeleted);
};

const addCardDecklistUnlimited = (
  deckListSelected: Decklist[],
  cardSeleted: Card,
) => {
  const cardfound = deckListSelected.find(
    (cardDeck) => cardDeck.card.name == cardSeleted.name,
  );

  return addCardLogicUnlimited(deckListSelected, cardfound, cardSeleted);
};

const dropCardDecklist = (deckListSelected: Decklist[], cardSeleted: Card) => {
  const cardfound = deckListSelected.find(
    (cardDeck) => cardDeck.card.name == cardSeleted.name,
  );

  return dropCardLogic(deckListSelected, cardfound, cardSeleted);
};

const dropCardDecklistUnlimited = (
  deckListSelected: Decklist[],
  cardSeleted: Card,
) => {
  const cardfound = deckListSelected.find(
    (cardDeck) => cardDeck.card.name == cardSeleted.name,
  );

  return dropCardLogicUnlimited(deckListSelected, cardfound, cardSeleted);
};

const normalizeTypeName = (value: string) =>
  value
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

const isTokenCard = (card: Card) =>
  card.types.some((type) => {
    const normalized = normalizeTypeName(type.name);
    return normalized === "ficha" || normalized === "token";
  });

export const DeckCreator = ({
  cards,
  propertiesCards,
  totalPages,
  totalCards,
  perPage,
  mainDeck,
  sideDeck,
  tokenDeck,
  initialFilters,
  initialPage = 1,
  className,
  hasSession = false,
  simulatorUrl,
  archetypes = [],
  deckId,
  deckData,
  isOwnerDeck = false,
  canEditDeck = true,
  canDeleteDeck = false,
  disableDeckRules = false,
  singleDeck = false,
  singleDeckTitle = "Mazo",
  showShareButton = true,
  showUserDecksButton = true,
  forcePrivateSave = false,
  isAdminDeck = false,
  skipDeckLimitCheck = false,
  showSaveControls = true,
  enableBulkAdd = false,
  includeExclusive = false,
}: Props) => {
  const showLoading = useUIStore((state) => state.showLoading);
  const hideLoading = useUIStore((state) => state.hideLoading);
  const hasImportedRef = useRef(false);
  const lastDeckSignatureRef = useRef<string | null>(null);
  const manualRefreshRef = useRef(0);
  const lastDeckIdRef = useRef<string | null>(null);
  const [cardsState, setCardsState] = useState(cards);
  const [totalPagesState, setTotalPagesState] = useState(totalPages);
  const [currentPage, setCurrentPage] = useState(initialPage);
  const [currentFilters, setCurrentFilters] = useState<PaginationFilters>(
    initialFilters ?? {},
  );
  const [deckListMain, setDeckListMain] = useState<Decklist[]>([]);
  const [deckListLimbo, setDeckListLimbo] = useState<Decklist[]>([]);
  const [deckListSide, setDeckListSide] = useState<Decklist[]>([]);
  const [deckListToken, setDeckListToken] = useState<Decklist[]>([]);
  // Controla el colapso del panel de busqueda para pantallas grandes.
  const [isFinderCollapsed, setIsFinderCollapsed] = useState(false);
  // Evita transiciones costosas mientras se alterna la vista de pantalla completa.
  const [isFullscreenToggling, setIsFullscreenToggling] = useState(false);
  const fullscreenToggleRef = useRef<number | null>(null);
  // Centraliza el modal de detalle para evitar duplicados entre buscador y mazos.
  const [detailCards, setDetailCards] = useState<Card[]>([]);
  const [detailIndex, setDetailIndex] = useState(0);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [manualRefreshKey, setManualRefreshKey] = useState(0);
  const [bulkFilters, setBulkFilters] = useState<PaginationFilters>(
    initialFilters ?? {},
  );
  const [isBulkAdding, setIsBulkAdding] = useState(false);
  const handleBulkFiltersUpdate = useCallback((filters: PaginationFilters) => {
    setBulkFilters((prev) => {
      // Evita loops de estado cuando los filtros no cambian realmente.
      if (JSON.stringify(prev) === JSON.stringify(filters)) {
        return prev;
      }
      return filters;
    });
  }, []);

  const importDeck = useCallback(() => {
    const manualRefreshTriggered =
      manualRefreshRef.current !== manualRefreshKey;
    if (manualRefreshTriggered) {
      // Permite recargar el mazo actual cuando se re-selecciona el mismo deck.
      hasImportedRef.current = false;
      lastDeckSignatureRef.current = null;
      manualRefreshRef.current = manualRefreshKey;
    }
    const hasIncomingDeck =
      (mainDeck?.length ?? 0) > 0 ||
      (sideDeck?.length ?? 0) > 0 ||
      (tokenDeck?.length ?? 0) > 0;
    const nextSignature = JSON.stringify({
      main: (mainDeck ?? []).map((item) => ({
        id: item.card.id,
        count: item.count,
      })),
      side: (sideDeck ?? []).map((item) => ({
        id: item.card.id,
        count: item.count,
      })),
      token: (tokenDeck ?? []).map((item) => ({
        id: item.card.id,
        count: item.count,
      })),
    });

    // Evita sobrescribir el mazo del usuario cuando cambian los filtros/busquedas.
    if (!hasIncomingDeck) {
      if (manualRefreshTriggered) {
        hideLoading();
      }
      return;
    }
    if (lastDeckSignatureRef.current !== nextSignature) {
      hasImportedRef.current = false;
      lastDeckSignatureRef.current = nextSignature;
    }
    if (hasImportedRef.current) return;

    if (disableDeckRules) {
      // En modo admin se importa el mazo sin limites ni particiones automaticas.
      if (singleDeck) {
        const combined = [...(mainDeck ?? []), ...(sideDeck ?? [])];
        const combinedMap = new Map<string, Decklist>();
        combined.forEach((item) => {
          const key = item.card.id;
          const existing = combinedMap.get(key);
          if (existing) {
            // Unifica cantidades cuando una carta aparece en varias secciones.
            existing.count += item.count;
          } else {
            combinedMap.set(key, { card: item.card, count: item.count });
          }
        });
        setDeckListMain(sortDecklistByTypeOrder(Array.from(combinedMap.values())));
        setDeckListLimbo([]);
        setDeckListSide([]);
        setDeckListToken(sortDecklistByTypeOrder(uniqueTokenEntries(tokenDeck ?? [])));
        hasImportedRef.current = true;
        hideLoading();
        return;
      }

      setDeckListMain(sortDecklistByTypeOrder(mainDeck ?? []));
      setDeckListLimbo([]);
      setDeckListSide(sortDecklistByTypeOrder(sideDeck ?? []));
      setDeckListToken(sortDecklistByTypeOrder(uniqueTokenEntries(tokenDeck ?? [])));
      hasImportedRef.current = true;
      hideLoading();
      return;
    }

    if (mainDeck) {
      const { mainDeck: main, limboDeck: limbo } = splitMainAndLimboDeck(
        mainDeck,
        {
          expectedMainCount: deckData?.cardsNumber,
        },
      );
      const sortedMain = sortDecklistByTypeOrder(main);
      const sortedLimbo = sortDecklistByTypeOrder(limbo);

      const mainCount = sortedMain.reduce((acc, deck) => acc + deck.count, 0);
      const limboCount = sortedLimbo.reduce((acc, deck) => acc + deck.count, 0);

      if (mainCount <= 40) setDeckListMain(sortedMain);
      if (limboCount <= 6) setDeckListLimbo(sortedLimbo);
    }

    if (sideDeck) {
      const sortedSide = sortDecklistByTypeOrder([...sideDeck]);
      const sideCount = sortedSide.reduce((acc, deck) => acc + deck.count, 0);

      if (sideCount <= 40) setDeckListSide(sortedSide);
    }

    if (tokenDeck) {
      const sortedToken = sortDecklistByTypeOrder(uniqueTokenEntries(tokenDeck));
      const tokenCount = sortedToken.reduce((acc, deck) => acc + deck.count, 0);

      if (tokenCount <= 10) setDeckListToken(sortedToken);
    }

    hasImportedRef.current = true;
    // Oculta el overlay cuando el mazo seleccionado ya fue importado.
    hideLoading();
  }, [
    deckData?.cardsNumber,
    mainDeck,
    sideDeck,
    tokenDeck,
    hideLoading,
    manualRefreshKey,
    disableDeckRules,
    singleDeck,
  ]);

  useEffect(() => {
    importDeck();
  }, [importDeck]);

  useEffect(() => {
    // Asegura recargar el mazo cuando cambia el id, incluso si las cartas son iguales.
    const nextDeckId = deckId ?? null;
    if (lastDeckIdRef.current !== nextDeckId) {
      hasImportedRef.current = false;
      lastDeckSignatureRef.current = null;
      lastDeckIdRef.current = nextDeckId;
    }
    // Asegura cerrar el overlay cuando cambia el mazo cargado en la vista.
    hideLoading();
  }, [deckId, hideLoading]);

  useEffect(() => {
    return () => {
      if (fullscreenToggleRef.current !== null) {
        window.clearTimeout(fullscreenToggleRef.current);
      }
    };
  }, []);

  const handleToggleFinderCollapse = useCallback(() => {
    setIsFinderCollapsed((prev) => !prev);
    setIsFullscreenToggling(true);
    if (fullscreenToggleRef.current !== null) {
      window.clearTimeout(fullscreenToggleRef.current);
    }
    fullscreenToggleRef.current = window.setTimeout(() => {
      setIsFullscreenToggling(false);
    }, 350);
  }, []);

  const fetchCards = useCallback(
    async (filters: PaginationFilters, page: number) => {
      // Se consulta el mismo action desde cliente para filtrar/paginar sin recargar la ruta.
      const result = await getPaginatedCards({
        page,
        ...filters,
      });

      setCardsState(result.cards);
      setTotalPagesState(result.totalPage);
      setCurrentPage(result.currentPage ?? page);
    },
    [],
  );

  const handleSearch = useCallback(
    async (filters: PaginationFilters) => {
      // Mantiene filtros/paginado en memoria para evitar dependencia de la URL.
      setCurrentFilters(filters);
      await fetchCards(filters, 1);
    },
    [fetchCards],
  );

  const handlePageChange = useCallback(
    async (page: number) => {
      await fetchCards(currentFilters, page);
    },
    [currentFilters, fetchCards],
  );

  const getCardCountsByDeck = useCallback(
    (cardId: string) => {
      const countIn = (list: Decklist[]) =>
        list.reduce(
          (acc, deck) => (deck.card.idd === cardId ? acc + deck.count : acc),
          0,
        );
      return {
        main: countIn(deckListMain),
        limbo: countIn(deckListLimbo),
        side: countIn(deckListSide),
        token: countIn(deckListToken),
      };
    },
    [deckListMain, deckListLimbo, deckListSide, deckListToken],
  );

  const addCard = (cardSeleted: Card) => {
    if (!singleDeck && isTokenCard(cardSeleted)) {
      addCardTokenDeck(cardSeleted);
      return;
    }

    const isLimboByType = cardSeleted.types.some((type) => type.name === "Limbo");
    const existsInMain = deckListMain.some(
      (cardDeck) => cardDeck.card.name === cardSeleted.name,
    );
    const existsInLimbo = deckListLimbo.some(
      (cardDeck) => cardDeck.card.name === cardSeleted.name,
    );
    // Cuando una carta llega sin tipos (fallback), respetamos la sección donde ya existe.
    const shouldUseLimboDeck =
      isLimboByType || (!isLimboByType && !existsInMain && existsInLimbo);

    if (disableDeckRules) {
      // En mazos estructurados no hay limites ni restricciones por tipo.
      if (singleDeck) {
        const result = addCardDecklistUnlimited(deckListMain, cardSeleted);
        if (result) {
          setDeckListMain(result);
        }
        return;
      }

      if (!shouldUseLimboDeck) {
        const result = addCardDecklistUnlimited(deckListMain, cardSeleted);
        if (result) {
          setDeckListMain(result);
        }
      } else {
        const result = addCardDecklistUnlimited(deckListLimbo, cardSeleted);
        if (result) {
          setDeckListLimbo(result);
        }
      }
      return;
    }

    const counts = getCardCountsByDeck(cardSeleted.idd);
    const totalCount = counts.main + counts.limbo + counts.side;
    // Las legendarias solo permiten 1 copia y no pueden estar en otro mazo.
    if (cardSeleted.limit === "1") {
      const hasOtherDeck = shouldUseLimboDeck
        ? counts.main > 0 || counts.side > 0
        : counts.limbo > 0 || counts.side > 0;
      if (hasOtherDeck) return;
      const hasSameInDeck = shouldUseLimboDeck
        ? counts.limbo > 0
        : counts.main > 0;
      if (hasSameInDeck) return;
    }
    if (totalCount >= 2) return;

    if (cardSeleted.types.filter((type) => type.name === "Alma").length > 0) {
      return;
    }
    if (cardSeleted.types.filter((type) => type.name === "Ficha").length > 0) {
      return;
    }

    if (!shouldUseLimboDeck) {
      if (deckListMain.reduce((acc, deck) => acc + deck.count, 0) > 39) return;
      const result = addCardDecklist(deckListMain, cardSeleted);
      if (result) {
        setDeckListMain(result);
      }
    } else {
      if (deckListLimbo.reduce((acc, deck) => acc + deck.count, 0) > 5) return;

      const result = addCardDecklist(deckListLimbo, cardSeleted);
      if (result) {
        setDeckListLimbo(result);
      }
    }
  };

  const dropCard = (cardSeleted: Card) => {
    const isLimboByType = cardSeleted.types.some((type) => type.name === "Limbo");
    const existsInMain = deckListMain.some(
      (cardDeck) => cardDeck.card.name === cardSeleted.name,
    );
    const existsInLimbo = deckListLimbo.some(
      (cardDeck) => cardDeck.card.name === cardSeleted.name,
    );
    const shouldUseLimboDeck =
      isLimboByType || (!isLimboByType && !existsInMain && existsInLimbo);

    if (disableDeckRules) {
      // En mazos estructurados se descuenta una carta a la vez sin limites.
      if (singleDeck) {
        const result = dropCardDecklistUnlimited(deckListMain, cardSeleted);
        if (result) {
          setDeckListMain(result);
        }
        return;
      }

      if (!shouldUseLimboDeck) {
        const result = dropCardDecklistUnlimited(deckListMain, cardSeleted);
        if (result) {
          setDeckListMain(result);
        }
      } else {
        const result = dropCardDecklistUnlimited(deckListLimbo, cardSeleted);
        if (result) {
          setDeckListLimbo(result);
        }
      }
      return;
    }

    if (singleDeck) {
      const result = dropCardDecklist(deckListMain, cardSeleted);
      if (result) {
        setDeckListMain(result);
      }
      return;
    }

    if (!shouldUseLimboDeck) {
      const result = dropCardDecklist(deckListMain, cardSeleted);
      if (result) {
        setDeckListMain(result);
      }
    } else {
      const result = dropCardDecklist(deckListLimbo, cardSeleted);
      if (result) {
        setDeckListLimbo(result);
      }
    }
  };

  const dropCardSideDeck = (cardSeleted: Card) => {
    if (singleDeck) return;
    if (disableDeckRules) {
      const result = dropCardDecklistUnlimited(deckListSide, cardSeleted);
      if (result) {
        setDeckListSide(result);
      }
      return;
    }
    const result = dropCardDecklist(deckListSide, cardSeleted);
    if (result) {
      setDeckListSide(result);
    }
  };

  const addCardSideDeck = (cardSeleted: Card) => {
    if (singleDeck) return;
    if (disableDeckRules) {
      const result = addCardDecklistUnlimited(deckListSide, cardSeleted);
      if (result) {
        setDeckListSide(result);
      }
      return;
    }

    const counts = getCardCountsByDeck(cardSeleted.idd);
    const totalCount = counts.main + counts.limbo + counts.side;
    // Las legendarias solo permiten 1 copia y no pueden estar en otro mazo.
    if (cardSeleted.limit === "1") {
      if (counts.main > 0 || counts.limbo > 0 || counts.side > 0) return;
    }
    if (totalCount >= 2) return;

    if (cardSeleted.types.filter((type) => type.name === "Alma").length > 0) {
      return;
    }
    if (cardSeleted.types.filter((type) => type.name === "Ficha").length > 0) {
      return;
    }
    if (deckListSide.reduce((acc, deck) => acc + deck.count, 0) > 9) return;

    const result = addCardDecklist(deckListSide, cardSeleted);
    if (result) {
      setDeckListSide(result);
    }
  };

  const addCardTokenDeck = (cardSeleted: Card) => {
    if (singleDeck || !isTokenCard(cardSeleted)) return;
    setDeckListToken((current) => {
      const tokenCount = current.reduce((acc, deck) => acc + deck.count, 0);
      if (tokenCount >= 10 || current.some(
        (entry) => tokenCopyKey(entry.card) === tokenCopyKey(cardSeleted),
      )) return current;
      return [{ card: cardSeleted, count: 1 }, ...current];
    });
  };

  const dropCardTokenDeck = (cardSeleted: Card) => {
    if (singleDeck) return;
    const result = dropCardDecklistUnlimited(deckListToken, cardSeleted);
    if (result) {
      setDeckListToken(result);
    }
  };

  const clearDecklist = () => {
    setDeckListMain([]);
    setDeckListLimbo([]);
    setDeckListSide([]);
    setDeckListToken([]);
  };

  const sortMainDeck = useCallback(() => {
    setDeckListMain((prev) => sortDecklistByTypeOrder(prev));
  }, []);

  const sortLimboDeck = useCallback(() => {
    setDeckListLimbo((prev) => sortDecklistByTypeOrder(prev));
  }, []);

  const sortSideDeck = useCallback(() => {
    setDeckListSide((prev) => sortDecklistByTypeOrder(prev));
  }, []);

  const sortTokenDeck = useCallback(() => {
    setDeckListToken((prev) => sortDecklistByTypeOrder(prev));
  }, []);

  const openDetail = useCallback((cardsList: Card[], index: number) => {
    setDetailCards(cardsList);
    setDetailIndex(index);
    setIsDetailOpen(true);
  }, []);

  const closeDetail = useCallback(() => {
    setIsDetailOpen(false);
  }, []);

  const totalCardsInDecks =
    deckListMain.reduce((acc, deck) => acc + deck.count, 0) +
    deckListLimbo.reduce((acc, deck) => acc + deck.count, 0) +
    deckListSide.reduce((acc, deck) => acc + deck.count, 0) +
    deckListToken.reduce((acc, deck) => acc + deck.count, 0);
  // El guardado para dueños depende de la ventana de edición de torneo,
  // pero para no dueños debe permitirse clonar/guardar siempre que el mazo sea público.
  const canSaveAsOwnDeck = isOwnerDeck
    ? canEditDeck
    : deckData
      ? Boolean(deckData.visible)
      : true;

  const cardCounts = useMemo(() => {
    const totals: Record<string, number> = {};
    const addCounts = (list: Decklist[]) => {
      list.forEach((deck) => {
        totals[deck.card.id] = (totals[deck.card.id] ?? 0) + deck.count;
      });
    };
    addCounts(deckListMain);
    addCounts(deckListLimbo);
    addCounts(deckListSide);
    addCounts(deckListToken);
    return totals;
  }, [deckListMain, deckListLimbo, deckListSide, deckListToken]);

  const hasBulkFilters = useMemo(
    () =>
      Object.values(bulkFilters).some(
        (value) => typeof value === "string" && value.trim().length > 0,
      ),
    [bulkFilters],
  );

  const handleBulkAdd = useCallback(async () => {
    if (!enableBulkAdd || !hasBulkFilters || isBulkAdding) return;
    setIsBulkAdding(true);
    try {
      showLoading("Agregando cartas filtradas...");
      const cards = await getCardsByFiltersAction(bulkFilters);

      setDeckListMain((prev) => {
        const map = new Map<string, Decklist>();
        prev.forEach((item) => {
          map.set(item.card.id, { ...item });
        });

        cards.forEach((card) => {
          const existing = map.get(card.id);
          if (existing) {
            // Suma una copia adicional por carta filtrada.
            existing.count += 1;
          } else {
            map.set(card.id, { card, count: 1 });
          }
        });

        return Array.from(map.values());
      });
    } catch {
      // El estado UI ya muestra el error general.
    } finally {
      hideLoading();
      setIsBulkAdding(false);
    }
  }, [
    bulkFilters,
    enableBulkAdd,
    hasBulkFilters,
    hideLoading,
    isBulkAdding,
    showLoading,
  ]);

  return (
    <div
      className={clsx("flex h-full flex-row gap-0 overflow-hidden", className)}
    >
      {/* min-h-0 permite que cada columna tenga su propio scroll en el layout flex. */}
      <section
        className={clsx(
          "flex min-h-0 min-w-0 flex-col h-full overflow-visible",
          isFinderCollapsed
            ? "flex-none w-0 overflow-hidden opacity-0"
            : "flex-1 w-1/2",
        )}
      >
        <div className="min-h-full overflow-y-auto pr-2 md:px-2 lg:pl-2 lg:pr-0 md:pt-3 pb-10">
          <CardFinder
            cards={cardsState}
            propertiesCards={propertiesCards}
            totalPage={totalPagesState}
            cols={2}
            addCard={addCard}
            addCardSidedeck={singleDeck ? undefined : addCardSideDeck}
            currentPage={currentPage}
            onPageChange={handlePageChange}
            onSearch={handleSearch}
            totalCards={totalCards}
            perPage={perPage}
            useAdvancedFilters
            layoutVariant="embedded"
            layoutColumns={{ md: 2, lg: 4, xl: 4 }}
            layoutColumnsOpen={{ lg: 1, xl: 2 }}
            disableUrlSync
            disableGridAnimations
            enableCompactSearchLayout
            onOpenDetail={openDetail}
            isActive={!isFinderCollapsed}
            disableGridTransitions={isFullscreenToggling}
            cardCounts={cardCounts}
            highlightLegendaryCount
            allowRestrictedTypes={disableDeckRules}
            onFiltersUpdate={handleBulkFiltersUpdate}
            showBulkAction={enableBulkAdd && hasBulkFilters}
            onBulkAction={handleBulkAdd}
            isBulkActionLoading={isBulkAdding}
            bulkActionTitle="Agregar cartas filtradas"
            includeExclusive={includeExclusive}
          />
        </div>
      </section>

      <div className="relative flex shrink-0 items-center justify-center w-0">
        <div className="absolute w-px inset-y-0 left-1/2 -translate-x-1/2 bg-six-ink/10" />
      </div>

      <section
        className={clsx(
          "flex min-h-0 min-w-0 flex-col pb-10 h-full overflow-y-auto",
          isFinderCollapsed ? "flex-1 w-auto" : "flex-1 w-1/2",
        )}
      >
        <div className="min-h-full px-2 lg:pl-6 lg:pr-4  md:pt-3 pb-10">
          <div className="mt-4 mb-5 w-full">
            <OptionsDeckCreator
              deckListMain={deckListMain}
              deckListLimbo={deckListLimbo}
              deckListSide={deckListSide}
              deckListToken={deckListToken}
              clearDecklist={clearDecklist}
              isFinderCollapsed={isFinderCollapsed}
              onToggleFinderCollapse={handleToggleFinderCollapse}
              showSaveControls={showSaveControls}
              hasSession={hasSession}
              simulatorUrl={simulatorUrl}
              archetypes={archetypes}
              deckId={deckId}
              showUserDecksButton={showUserDecksButton}
              showSaveButton={canSaveAsOwnDeck && totalCardsInDecks > 0}
              showEditButton={isOwnerDeck && canEditDeck}
              showCloneButton={isOwnerDeck}
              showDeleteButton={canDeleteDeck}
              deckData={deckData}
              isOwnerDeck={isOwnerDeck}
              archetypeName={deckData?.archetype?.name ?? null}
              onRefreshCurrentDeck={() =>
                setManualRefreshKey((prev) => prev + 1)
              }
              showShareButton={showShareButton}
              forcePrivateSave={forcePrivateSave}
              isAdminDeck={isAdminDeck}
              skipDeckLimitCheck={skipDeckLimitCheck}
            />
          </div>
          <ShowDeck
            deckListMain={deckListMain}
            deckListLimbo={deckListLimbo}
            deckListSide={deckListSide}
            deckListToken={deckListToken}
            addCard={addCard}
            dropCard={dropCard}
            addCardSide={singleDeck ? undefined : addCardSideDeck}
            dropCardSide={singleDeck ? undefined : dropCardSideDeck}
            addCardToken={singleDeck ? undefined : addCardTokenDeck}
            dropCardToken={singleDeck ? undefined : dropCardTokenDeck}
            columnsLg={isFinderCollapsed ? 6 : 4}
            columnsXl={isFinderCollapsed ? 8 : 4}
            onOpenDetail={openDetail}
            highlightLegendaryCount
            singleDeck={singleDeck}
            singleDeckTitle={singleDeckTitle}
            autoSortByType={false}
            showSortButtons
            onSortMainDeck={sortMainDeck}
            onSortLimboDeck={sortLimboDeck}
            onSortSideDeck={sortSideDeck}
            onSortTokenDeck={sortTokenDeck}
          />
          <div className="h-6" aria-hidden />
        </div>
      </section>
      {isDetailOpen && detailCards.length > 0 && (
        <CardDetail
          cards={detailCards}
          indexList={detailIndex}
          isOpen={isDetailOpen}
          onClose={closeDetail}
        />
      )}
    </div>
  );
};
