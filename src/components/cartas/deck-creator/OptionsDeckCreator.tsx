"use client";

import { Card, ArchetypeOption, Deck } from "@/interfaces";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  IoCopyOutline,
  IoGameControllerOutline,
  IoHandRightOutline,
  IoImageOutline,
  IoLibraryOutline,
  IoShareSocialOutline,
  IoCreateOutline,
  IoSaveOutline,
  IoTrash,
} from "react-icons/io5";
import { GiCardExchange } from "react-icons/gi";
import { RiFullscreenExitLine, RiFullscreenLine } from "react-icons/ri";
import { RiEraserLine } from "react-icons/ri";
import { Decklistimage } from "@/components/cartas/decklist-image/DecklistImage";
import { SaveDeckForm } from "@/components/mazos/deck-save/SaveDeckForm";
import { Modal } from "@/components/ui/modal/modal";
import { UserDeckLibrary } from "@/components/mazos/deck-library/UserDeckLibrary";
import Link from "next/link";
import Image from "next/image";
import { cardImageBlurDataURL } from "@/models/images.models";
import { useAlertConfirmationStore, useToastStore, useUIStore } from "@/store";
import { useUserDecksStore } from "@/store/mazos/user-decks.store";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  deleteDeckAction,
  getUserDecksFilteredAction,
  saveDeck,
} from "@/actions";
import {
  encodeDecklistForQueryParam,
  serializeEncodedDeckSegment,
  serializeEncodedDecklist,
} from "@/utils/decklist";
import { buildPlayDeckUrl } from "@/utils/simulator-link";
import { resolveCardImageUrl } from "@/utils/card-image";
import { USER_DECK_LIMIT } from "@/models/deck-limits";

interface Decklist {
  count: number;
  card: Card;
}

interface Props {
  deckListMain: Decklist[];
  deckListLimbo: Decklist[];
  deckListSide: Decklist[];
  deckListToken: Decklist[];
  clearDecklist: () => void;
  isFinderCollapsed: boolean;
  onToggleFinderCollapse: () => void;
  showSaveControls?: boolean;
  editDeckUrl?: string;
  cloneDeckUrl?: string;
  hasSession?: boolean;
  // Dirección del simulador; con ella se muestra el botón "Juégalo".
  simulatorUrl?: string;
  // Enlace directo al simulador con un mazo ya guardado (detalle del mazo).
  playUrl?: string;
  // Solo los botones de acción, sin la barra de herramientas ni margen propio.
  inline?: boolean;
  loginCallbackUrl?: string;
  archetypes?: ArchetypeOption[];
  showFullscreenToggle?: boolean;
  showClearDeck?: boolean;
  showSaveButton?: boolean;
  showEditButton?: boolean;
  showCloneButton?: boolean;
  showDeleteButton?: boolean;
  deckId?: string;
  showUserDecksButton?: boolean;
  deckData?: Deck | null;
  isOwnerDeck?: boolean;
  archetypeName?: string | null;
  onRefreshCurrentDeck?: () => void;
  showShareButton?: boolean;
  showImageButton?: boolean;
  showHandTestButton?: boolean;
  // Cambia de valor cuando otro componente pide abrir el modal de compartir.
  shareRequestKey?: number;
  forcePrivateSave?: boolean;
  isAdminDeck?: boolean;
  skipDeckLimitCheck?: boolean;
}

export const OptionsDeckCreator = ({
  deckListMain,
  deckListLimbo,
  deckListSide,
  deckListToken,
  clearDecklist,
  isFinderCollapsed,
  onToggleFinderCollapse,
  showSaveControls = false,
  editDeckUrl,
  cloneDeckUrl,
  hasSession = false,
  simulatorUrl,
  playUrl,
  inline = false,
  loginCallbackUrl,
  archetypes = [],
  showFullscreenToggle = true,
  showClearDeck = true,
  showSaveButton = true,
  showEditButton = true,
  showCloneButton = false,
  showDeleteButton = false,
  deckId,
  showUserDecksButton = false,
  deckData,
  isOwnerDeck = false,
  archetypeName,
  onRefreshCurrentDeck,
  showShareButton = true,
  showImageButton = true,
  showHandTestButton = true,
  shareRequestKey = 0,
  forcePrivateSave = false,
  isAdminDeck = false,
  skipDeckLimitCheck = false,
}: Props) => {
  const [showDeckImage, setShowDeckImage] = useState(false);
  const [showSaveDeck, setShowSaveDeck] = useState(false);
  const [showSharedDeck, setSharedDeck] = useState(false);
  const [showHandTest, setShowHandTest] = useState(false);
  const [showUserDecks, setShowUserDecks] = useState(false);
  const [saveMode, setSaveMode] = useState<"create" | "edit" | "clone">(
    "create",
  );
  const [saveInitialValues, setSaveInitialValues] = useState<{
    name?: string;
    description?: string | null;
    isPrivate?: boolean;
  } | null>(null);
  const [deckList, setDeckList] = useState("");
  const [copyState, setCopyState] = useState(false);
  const [mazoTest, setMazoText] = useState<Card[]>([]);
  const openAlertConfirmation = useAlertConfirmationStore(
    (state) => state.openAlertConfirmation,
  );
  const showToast = useToastStore((state) => state.showToast);
  const showLoading = useUIStore((state) => state.showLoading);
  const hideLoading = useUIStore((state) => state.hideLoading);
  const deleteUserDeck = useUserDecksStore((state) => state.deleteDeck);
  const refreshUserDecks = useUserDecksStore((state) => state.refreshDecks);
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const router = useRouter();

  const SIN_ARQUETIPO_ID = "67c5d1595d56151173f8f23b";

  const archetypeIdByName = useMemo(() => {
    const map = new Map<string, string>();
    archetypes.forEach((item) => {
      const name = item.name?.trim().toLowerCase();
      if (name && item.id) {
        map.set(name, item.id);
      }
    });
    return map;
  }, [archetypes]);

  const resolvedArchetypeId = useMemo(() => {
    const allCards = [...deckListMain, ...deckListLimbo, ...deckListSide];
    // El arquetipo solo se calcula con cartas de tipo "Unidad".
    const unitCards = allCards.filter((deckItem) =>
      deckItem.card.types.some((type) => type.name === "Unidad"),
    );
    let total = 0;
    let noArchetypeCount = 0;
    const counts: Record<string, number> = {};

    const resolveCardArchetypeId = (card: Card) => {
      const entry = card.archetypes.find((arch) => {
        const name = arch.name?.trim();
        return Boolean(name);
      });
      if (!entry) return undefined;
      if (entry.id) return entry.id;
      const name = entry.name?.trim().toLowerCase();
      if (name) return archetypeIdByName.get(name);
      return undefined;
    };

    unitCards.forEach((deckItem) => {
      const count = deckItem.count;
      total += count;
      const archetypeId = resolveCardArchetypeId(deckItem.card);
      if (!archetypeId) {
        noArchetypeCount += count;
        return;
      }
      counts[archetypeId] = (counts[archetypeId] ?? 0) + count;
    });

    if (total === 0) return SIN_ARQUETIPO_ID;
    if (noArchetypeCount / total > 0.5) return SIN_ARQUETIPO_ID;

    let maxId = "";
    let maxCount = -1;
    Object.entries(counts).forEach(([id, count]) => {
      if (count > maxCount) {
        maxCount = count;
        maxId = id;
      }
    });

    return maxId || SIN_ARQUETIPO_ID;
  }, [deckListMain, deckListLimbo, deckListSide, archetypeIdByName]);

  const resolvedArchetypeName = useMemo(() => {
    // Prioriza el arquetipo derivado de las cartas cuando el deck recien creado aun no carga la relacion.
    const found = archetypes.find((item) => item.id === resolvedArchetypeId);
    const candidate = found?.name ?? archetypeName ?? "";
    return candidate.trim().length > 0 ? candidate : "Sin arquetipo";
  }, [archetypes, resolvedArchetypeId, archetypeName]);

  const copyToClipboard = () => {
    setCopyState(true);
    navigator.clipboard.writeText(deckList);
  };

  // const priceDeck = () => {
  //     const main = deckListMain.reduce(
  //         (acc, deck) => acc + deck.card.price[0].price * deck.count,
  //         0
  //     );
  //     const limbo = deckListLimbo.reduce(
  //         (acc, deck) => acc + deck.card.price[0].price * deck.count,
  //         0
  //     );

  //     return main + limbo;
  // };

  const deckListText = () => {
    // Usamos separadores ASCII codificados para evitar errores de parseo en iOS.
    const mainEntries = [...deckListMain, ...deckListLimbo].map((deck) => ({
      code: deck.card.code,
      count: deck.count,
    }));
    const sideEntries = deckListSide.map((deck) => ({
      code: deck.card.code,
      count: deck.count,
    }));

    return serializeEncodedDecklist(mainEntries, sideEntries);
  };

  const tokenDeckListText = () => {
    const tokenEntries = deckListToken.map((deck) => ({
      code: deck.card.code,
      count: deck.count,
    }));

    return serializeEncodedDeckSegment(tokenEntries);
  };

  const deckShareUrl = () => {
    const deckCode = deckListText();
    // Usa el transporte versionado d1_ para evitar caracteres reservados en la URL.
    const encodedDeckCode = encodeDecklistForQueryParam(deckCode);
    return `https://soulsinxtinction.com/laboratorio?decklist=${encodedDeckCode}`;
  };

  const deckImage = () => {
    if (deckListMain.length > 0) {
      return `${deckListMain[0].card.code}-${deckListMain[0].card.idd}`;
    }

    return "";
  };

  const mainDeckCount = deckListMain.reduce((acc, deck) => acc + deck.count, 0);
  const tokenDeckCount = deckListToken.reduce((acc, deck) => acc + deck.count, 0);

  const createCodeDeck = () => {
    // Actualizar estados
    setDeckList(deckShareUrl());
    setCopyState(false);
    setSharedDeck(true);
  };

  // Permite abrir el modal de compartir desde un botón que vive fuera de esta barra.
  useEffect(() => {
    if (shareRequestKey > 0) createCodeDeck();
    // Solo debe reaccionar al cambio de la señal.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shareRequestKey]);

  const shuffleDeck = () => {
    const cards = deckListMain.map((card) => card.card);
    setMazoText(cards.sort(() => 0.5 - Math.random()));
  };

  const handTest = () => {
    shuffleDeck();
    setShowHandTest(true);
  };

  const handleClearDecklist = () => {
    // Evita limpiezas accidentales del mazo al confirmar la accion.
    openAlertConfirmation({
      text: "¿Deseas limpiar el mazo?",
      description: "Se eliminaran todas las cartas del mazo actual.",
      action: async () => {
        clearDecklist();
        return true;
      },
    });
  };

  const handleOpenSave = async () => {
    if (!hasSession) {
      const query = searchParams?.toString();
      const currentUrl = loginCallbackUrl
        ? loginCallbackUrl
        : query
          ? `${pathname}?${query}`
          : pathname;
      router.push(`/auth/login?callbackUrl=${encodeURIComponent(currentUrl)}`);
      return;
    }

    if (skipDeckLimitCheck) {
      // En mazos admin no se controla el limite de 12 mazos.
      setSaveMode("create");
      setSaveInitialValues(null);
      setShowSaveDeck(true);
      return;
    }

    const maxDecks = USER_DECK_LIMIT;
    try {
      // Evita abrir el modal si ya se alcanzó el límite de mazos sin torneo.
      const countResult = await getUserDecksFilteredAction({
        tournament: "without",
        archetypeId: "",
        date: "recent",
        likes: false,
        page: 1,
      });
      if (countResult.totalCount >= maxDecks) {
        showToast(
          `Ya alcanzaste el número máximo de mazos guardados permitidos (${USER_DECK_LIMIT}).`,
          "warning",
        );
        return;
      }
    } catch (error) {
      showToast(
        error instanceof Error
          ? error.message
          : "No se pudo validar el límite de mazos.",
        "error",
      );
      return;
    }
    setSaveMode("create");
    setSaveInitialValues(null);
    setShowSaveDeck(true);
  };

  const handleDeleteDeck = () => {
    if (!deckData?.id) return;
    openAlertConfirmation({
      text: "¿Deseas eliminar este mazo?",
      description: "Esta acción eliminará el mazo permanentemente.",
      action: async () => {
        let isNavigating = false;
        showLoading("Eliminando mazo...");
        try {
          await deleteDeckAction({ deckId: deckData.id });
          // Limpia el mazo actual para que la vista no muestre cartas huérfanas.
          clearDecklist();
          await refreshUserDecks(hasSession);
          showToast("Mazo eliminado correctamente.", "success");
          isNavigating = true;
          showLoading("Cargando mazo...");
          // En mazos admin se regresa al listado del panel para evitar salir del admin.
          router.push(isAdminDeck ? "/admin/mazos" : "/laboratorio");
          return true;
        } catch (error) {
          showToast(
            error instanceof Error
              ? error.message
              : "No se pudo eliminar el mazo.",
            "error",
          );
          return false;
        } finally {
          if (!isNavigating) {
            hideLoading();
          }
        }
      },
    });
  };

  const openSaveModal = (mode: "edit" | "clone") => {
    setSaveMode(mode);
    setSaveInitialValues({
      name: deckData?.name ?? "",
      description: deckData?.description ?? "",
      isPrivate: deckData ? !deckData.visible : false,
    });
    setShowSaveDeck(true);
  };

  // Último mazo enviado al simulador, para no guardar otra copia si no cambió.
  const lastPlayedDeckRef = useRef<{ key: string; deckId: string } | null>(
    null,
  );

  // "Juégalo": guarda el mazo si hace falta y abre el lobby del simulador
  // en otra pestaña con ese mazo seleccionado.
  const handlePlayDeck = async () => {
    if (!simulatorUrl) return;

    if (!hasSession) {
      showToast("Inicia sesión para guardar el mazo y jugarlo.", "warning");
      const query = searchParams?.toString();
      const currentUrl = loginCallbackUrl
        ? loginCallbackUrl
        : query
          ? `${pathname}?${query}`
          : pathname;
      router.push(`/auth/login?callbackUrl=${encodeURIComponent(currentUrl)}`);
      return;
    }

    if (mainDeckCount < 40) {
      showToast(
        "El mazo principal necesita 40 cartas para jugarlo en el simulador.",
        "warning",
      );
      return;
    }

    const deckListValue = deckListText();
    const tokenDeckListValue = tokenDeckListText();
    const contentKey = `${deckListValue}#${tokenDeckListValue}`;
    if (lastPlayedDeckRef.current?.key === contentKey) {
      window.open(
        buildPlayDeckUrl(simulatorUrl, lastPlayedDeckRef.current.deckId),
        "_blank",
      );
      return;
    }

    // La pestaña se abre antes de guardar: después de una espera el
    // navegador la trataría como ventana emergente y la bloquearía.
    const simulatorTab = window.open("about:blank", "_blank");
    const ownsCurrentDeck = Boolean(deckData && isOwnerDeck);

    showLoading("Preparando mazo...");
    const resp = await saveDeck({
      // Un mazo nuevo toma el nombre del arquetipo; uno cargado conserva los suyos.
      name: (deckData?.name ?? resolvedArchetypeName).slice(0, 30),
      description: deckData?.description ?? "",
      archetypesId: resolvedArchetypeId,
      // Lo que se guarda por primera vez desde aquí queda privado.
      visible: ownsCurrentDeck ? (deckData?.visible ?? false) : false,
      cardsNumber: mainDeckCount,
      deckList: deckListValue,
      tokenCardsNumber: tokenDeckCount,
      tokenDeckList: tokenDeckListValue,
      imgDeck: deckImage(),
      deckId: ownsCurrentDeck ? deckData?.id : undefined,
    });
    hideLoading();

    if (!resp.success || !resp.deckId) {
      simulatorTab?.close();
      showToast(resp.message ?? "No se pudo guardar el mazo.", "warning");
      return;
    }

    lastPlayedDeckRef.current = { key: contentKey, deckId: resp.deckId };
    const playUrl = buildPlayDeckUrl(simulatorUrl, resp.deckId);
    if (simulatorTab) {
      simulatorTab.location.href = playUrl;
    } else {
      window.location.href = playUrl;
    }
    showToast(
      ownsCurrentDeck
        ? "Mazo guardado. Se abrió en el simulador."
        : "Mazo guardado en tus mazos. Se abrió en el simulador.",
      "success",
    );
    await refreshUserDecks(hasSession);
    if (!ownsCurrentDeck) {
      // El laboratorio pasa a mostrar la copia recién guardada como mazo propio.
      router.push(`/laboratorio?id=${resp.deckId}`);
    }
  };

  const handleQuickSave = () => {
    if (!deckData) return;
    openAlertConfirmation({
      text: "¿Deseas guardar los cambios del mazo?",
      description: "Se guardarán los cambios en las cartas actuales.",
      action: async () => {
        showLoading("Guardando mazo...");
        const resp = await saveDeck({
          name: deckData.name,
          description: deckData.description ?? "",
          archetypesId: resolvedArchetypeId,
          visible: forcePrivateSave ? false : (deckData.visible ?? false),
          cardsNumber: mainDeckCount,
          deckList: deckListText(),
          tokenCardsNumber: tokenDeckCount,
          tokenDeckList: tokenDeckListText(),
          imgDeck: deckImage(),
          deckId: deckData.id,
          isAdminDeck,
        });
        hideLoading();

        if (!resp.success) {
          showToast(resp.message ?? "No se pudo guardar el mazo.", "warning");
          return false;
        }

        showToast("Mazo guardado correctamente.", "success");
        await refreshUserDecks(hasSession);
        return true;
      },
    });
  };

  const closeDeckImage = () => {
    setShowDeckImage(false);
  };

  const actionButtonClass =
    "inline-flex h-10 w-10 items-center justify-center rounded-lg border border-six-ink/10 bg-six-surface p-2 text-six-mut shadow-six-soft transition hover:border-six-vio hover:text-six-mag";
  const primaryActionButtonClass =
    "inline-flex h-10 w-10 items-center justify-center rounded-lg border border-six-ink/10 bg-amber-100 p-2 text-amber-700 shadow-six-soft transition hover:border-six-vio dark:bg-amber-400/10 dark:text-amber-300";
  // Mismo formato que Clonar, con el degradado de la portada: lleva a jugar.
  const playButtonClass =
    "inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-six-mag/40 bg-six-pulse px-3 text-xs font-semibold leading-none text-white shadow-six-soft transition hover:brightness-110";
  const resolvedDeckId =
    saveMode === "clone"
      ? undefined
      : saveMode === "edit"
        ? deckData?.id
        : deckId;

  return (
    <>
      <div
        className={
          inline
            ? "flex flex-wrap items-center gap-2"
            : "mb-3 flex flex-wrap items-start justify-between gap-3 sm:gap-4"
        }
      >
        <div className={inline ? "hidden" : "flex flex-wrap gap-1 sm:gap-2"}>
          {/* {session?.user && 
            <button
                className="btn-short"
                title="Nuevo Mazo"
                onClick={saveDeck}
            >
                <IoCreateOutline className="w-6 h-6 -mb-0.5" />
            </button>
            }

            {session?.user && 
            <button
                className="btn-short"
                title="Guardar Mazo"
                onClick={saveDeck}
            >
                <IoSaveOutline className="w-6 h-6 -mb-0.5" />
            </button>
            } */}

          {showFullscreenToggle && (
            <button
              className={primaryActionButtonClass}
              title={
                isFinderCollapsed
                  ? "Salir de pantalla completa de mazos"
                  : "Pantalla completa de mazos"
              }
              onClick={onToggleFinderCollapse}
            >
              {isFinderCollapsed ? (
                <RiFullscreenExitLine className="h-4 w-4 sm:h-6 sm:w-6" />
              ) : (
                <RiFullscreenLine className="h-4 w-4 sm:h-6 sm:w-6" />
              )}
            </button>
          )}

          {showShareButton && (
            <button
              className={actionButtonClass}
              title="Exportar Mazo"
              onClick={createCodeDeck}
            >
              <IoShareSocialOutline className="w-4 h-4 sm:w-6 sm:h-6" />
            </button>
          )}

          {hasSession && showUserDecksButton && (
            <button
              className={actionButtonClass}
              title="Ver mis mazos"
              onClick={() => setShowUserDecks(true)}
            >
              <IoLibraryOutline className="w-4 h-4 sm:w-6 sm:h-6" />
            </button>
          )}

          {showImageButton && (
            <button
              className={actionButtonClass}
              title="Exportar Imagen"
              onClick={() => setShowDeckImage(true)}
            >
              <IoImageOutline className="w-4 h-4 sm:w-6 sm:h-6" />
            </button>
          )}
          {showHandTestButton && (
            <button
              className={actionButtonClass}
              title="Prueba Manos"
              onClick={handTest}
            >
              <IoHandRightOutline className="w-4 h-4 sm:w-6 sm:h-6" />
            </button>
          )}
          {showClearDeck && (
            <button
              className={actionButtonClass}
              title="Limpiar Mazo"
              onClick={handleClearDecklist}
            >
              <RiEraserLine className="w-4 h-4 sm:w-6 sm:h-6" />
            </button>
          )}
          {simulatorUrl && !isAdminDeck && (
            <button
              type="button"
              title="Guardar el mazo y abrirlo en el simulador"
              onClick={handlePlayDeck}
              className={playButtonClass}
            >
              <IoGameControllerOutline className="h-4 w-4" />
              Jugar
            </button>
          )}
          {/* <span className="flex flex-row py-2 px-2 font-bold col-span-2">
                <IoLogoUsd className="w-6 h-6 -mb-0.5" /> {priceDeck()}
            </span> */}
        </div>
        {showSaveControls && (
          <div className="flex items-center gap-1 sm:gap-2 h-full">
            {isOwnerDeck ? (
              <>
                {showDeleteButton && (
                  <button
                    type="button"
                    onClick={handleDeleteDeck}
                    title="Eliminar mazo"
                    className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-red-200 bg-red-600 text-white shadow-six-soft transition hover:bg-red-500 dark:border-red-500/40 dark:bg-red-500/20 dark:text-red-200"
                  >
                    <IoTrash className="h-4 w-4" />
                  </button>
                )}
                {showEditButton && (
                  <button
                    type="button"
                    onClick={() => openSaveModal("edit")}
                    title="Editar mazo"
                    className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-blue-200 bg-blue-600 text-white shadow-six-soft transition hover:bg-blue-500 dark:border-blue-500/40 dark:bg-blue-500/20 dark:text-blue-200"
                  >
                    <IoCreateOutline className="h-4 w-4" />
                  </button>
                )}
                {showCloneButton && (
                  <button
                    type="button"
                    onClick={() => openSaveModal("clone")}
                    title="Clonar mazo"
                    className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-six-vio/40 bg-six-vio text-white shadow-six-soft transition hover:bg-six-vio"
                  >
                    <GiCardExchange className="h-4 w-4" />
                  </button>
                )}
                {showSaveButton && (
                  <button
                    type="button"
                    onClick={handleQuickSave}
                    title="Guardar cambios"
                    className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-emerald-200 bg-emerald-600 text-white shadow-six-soft transition hover:bg-emerald-500 dark:border-emerald-500/40 dark:bg-emerald-500/20 dark:text-emerald-200"
                  >
                    <IoSaveOutline className="h-4 w-4" />
                  </button>
                )}
              </>
            ) : (
              <>
                {showEditButton && editDeckUrl && (
                  <Link
                    href={editDeckUrl}
                    title="Editar mazo"
                    className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-blue-200 bg-blue-600 px-3 text-xs font-semibold leading-none text-white shadow-six-soft transition hover:bg-blue-500 dark:border-blue-500/40 dark:bg-blue-500/20 dark:text-blue-200"
                  >
                    Editar
                    <IoCreateOutline className="h-4 w-4" />
                  </Link>
                )}
                {showCloneButton && cloneDeckUrl && (
                  <Link
                    href={cloneDeckUrl}
                    title="Clonar mazo"
                    className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-six-vio/40 bg-six-vio px-3 text-xs font-semibold leading-none text-white shadow-six-soft transition hover:bg-six-vio"
                  >
                    Clonar
                    <GiCardExchange className="h-4 w-4" />
                  </Link>
                )}
                {showSaveButton && (
                  <button
                    type="button"
                    onClick={handleOpenSave}
                    className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-emerald-200 bg-emerald-600 px-3 text-xs font-semibold leading-none text-white shadow-six-soft transition hover:bg-emerald-500 dark:border-emerald-500/40 dark:bg-emerald-500/20 dark:text-emerald-200"
                  >
                    Guardar
                    <IoSaveOutline className="h-4 w-4" />
                  </button>
                )}
              </>
            )}
            {playUrl && (
              <Link
                href={playUrl}
                target="_blank"
                rel="noopener noreferrer"
                title="Abrir el simulador con este mazo"
                className={playButtonClass}
              >
                Jugar
                <IoGameControllerOutline className="h-4 w-4" />
              </Link>
            )}
          </div>
        )}
      </div>
      {showDeckImage && (
        <div className="w-full overflow-auto">
          <Decklistimage
            maindeck={deckListMain}
            limbodeck={deckListLimbo}
            close={closeDeckImage}
          />
        </div>
      )}
      {showSharedDeck && (
        <Modal
          className="left-1/2 top-1/2 w-[92%] max-w-xl -translate-x-1/2 -translate-y-1/2 rounded-lg border border-six-ink/10 bg-six-surface shadow-2xl transition-all overflow-hidden"
          close={() => setSharedDeck(false)}
        >
          <div className="flex max-h-[80vh] w-full flex-col overflow-hidden">
            <div className="flex items-center justify-between border-b border-six-ink/10 bg-six-paper px-5 py-4">
              <h1 className="text-lg font-bold text-six-ink sm:text-2xl">
                Enlace de tu mazo
              </h1>
            </div>
            <div className="flex flex-col gap-4 px-5 pb-6 pt-5 text-center">
              <p className="text-sm font-semibold text-six-ink sm:text-base">
                Comparte el enlace de tu mazo con tus amigos.
              </p>
              <div className="flex flex-col items-center justify-center gap-3">
                <button
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-six-vio px-4 py-2 text-sm font-semibold text-white shadow-six-soft transition hover:bg-six-vio"
                  onClick={copyToClipboard}
                >
                  <IoCopyOutline className="h-5 w-5" />
                  Copiar enlace
                </button>
              </div>
              {copyState && (
                <p className="text-sm font-semibold text-lime-600 dark:text-lime-400">
                  ¡Tu estrategia está lista! El mazo fue copiado al
                  portapapeles.
                </p>
              )}
              <div className="rounded-lg border border-six-ink/10 bg-six-paper p-3 text-sm font-semibold text-six-mut">
                <Link href={deckList} className="break-words">
                  {deckList}
                </Link>
              </div>
            </div>
          </div>
        </Modal>
      )}
      {showHandTest && (
        <Modal
          className="left-1/2 top-1/2 w-[94%] max-w-4xl -translate-x-1/2 -translate-y-1/2 rounded-lg border border-six-ink/10 bg-six-surface shadow-2xl transition-all overflow-hidden"
          close={() => setShowHandTest(false)}
        >
          <div className="flex max-h-[80vh] w-full flex-col overflow-hidden text-center">
            <div className="flex items-center justify-between border-b border-six-ink/10 bg-six-paper px-5 py-4">
              <h1 className="text-lg font-bold text-six-ink sm:text-xl">
                Prueba las manos de tu mazo
              </h1>
            </div>

            <div className="px-5 pb-6 pt-6">
              {mazoTest.length === 0 ? (
                <div className="rounded-lg border border-six-ink/10 bg-six-paper py-10 text-sm font-semibold text-six-mut">
                  No hay cartas en el mazo para mostrar una mano.
                </div>
              ) : (
                <div className="grid grid-cols-3 gap-2 md:grid-cols-6">
                  {mazoTest.slice(0, 6).map((card) => {
                    const imageSrc = resolveCardImageUrl(card);

                    return (
                    <div key={card.id}>
                      <Image
                        width={500}
                        height={718}
                        src={imageSrc}
                        alt={card.name}
                        title={card.name}
                        blurDataURL={cardImageBlurDataURL}
                        placeholder="blur"
                        className="rounded-lg drop-shadow-md"
                      />
                    </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="px-5 pb-6">
              <button
                className="inline-flex items-center justify-center rounded-lg bg-six-vio px-4 py-2 text-sm font-semibold text-white shadow-six-soft transition hover:bg-six-vio"
                onClick={shuffleDeck}
              >
                Volver a robar cartas
              </button>
            </div>
          </div>
        </Modal>
      )}
      {showSaveDeck && (
        <Modal
          className="left-1/2 top-1/2 w-[92%] max-w-xl -translate-x-1/2 -translate-y-1/2 rounded-lg border border-six-ink/10 bg-six-surface shadow-2xl transition-all overflow-hidden"
          close={() => setShowSaveDeck(false)}
        >
          <div className="flex max-h-[80vh] w-full flex-col overflow-hidden">
            <div className="flex items-center justify-between border-b border-six-ink/10 bg-six-paper px-5 py-4">
              <h1 className="text-lg font-bold text-six-ink sm:text-2xl">
                {saveMode === "edit"
                  ? "Editar mazo"
                  : saveMode === "clone"
                    ? "Clonar mazo"
                    : "Guardar mazo"}
              </h1>
            </div>
            <div className="overflow-auto">
              <SaveDeckForm
                deck={deckListText()}
                tokenDeck={tokenDeckListText()}
                imgDeck={deckImage()}
                mainDeckCount={mainDeckCount}
                tokenDeckCount={tokenDeckCount}
                onClose={() => setShowSaveDeck(false)}
                deckId={resolvedDeckId}
                initialValues={saveInitialValues ?? undefined}
                mode={saveMode}
                autoArchetypeId={resolvedArchetypeId}
                archetypeName={resolvedArchetypeName}
                forcePrivate={forcePrivateSave}
                isAdminDeck={isAdminDeck}
                skipPublicValidation={forcePrivateSave || isAdminDeck}
                // En mazos de torneo no se permite cambiar visibilidad al editar.
                hideVisibilityToggle={
                  (Boolean(deckData?.tournamentId) && saveMode === "edit") ||
                  forcePrivateSave ||
                  isAdminDeck
                }
              />
            </div>
          </div>
        </Modal>
      )}
      {showUserDecks && (
        <Modal
          className="left-1/2 top-1/2 w-[94%] max-w-5xl -translate-x-1/2 -translate-y-1/2 rounded-lg border border-six-ink/10 bg-six-surface shadow-2xl transition-all overflow-hidden"
          close={() => setShowUserDecks(false)}
        >
          <div className="flex max-h-[80vh] w-full flex-col overflow-hidden">
            <div className="flex items-center justify-between border-b border-six-ink/10 bg-six-paper px-5 py-4">
              <h1 className="text-lg font-bold text-six-ink sm:text-2xl">
                Mis mazos
              </h1>
            </div>
            <div className="overflow-auto px-5 pb-6 pt-5">
              <UserDeckLibrary
                archetypes={archetypes}
                hasSession={hasSession}
                onSelect={(deck, event) => {
                  const currentDeckId = deckData?.id ?? deckId ?? null;
                  if (currentDeckId && deck.id === currentDeckId) {
                    // Fuerza recarga del mazo actual para descartar cambios locales.
                    event.preventDefault();
                    event.stopPropagation();
                    setShowUserDecks(false);
                    showLoading("Actualizando mazo...");
                    onRefreshCurrentDeck?.();
                    router.refresh();
                    return;
                  }
                  showLoading("Cargando mazo...");
                  setShowUserDecks(false);
                }}
                emptyStateText="Aún no tienes mazos guardados."
                onDeleteDeck={(deckId) => {
                  openAlertConfirmation({
                    text: "¿Deseas eliminar este mazo?",
                    description:
                      "Esta acción eliminará el mazo permanentemente.",
                    action: async () => {
                      showLoading("Eliminando mazo...");
                      const success = await deleteUserDeck(deckId);
                      hideLoading();
                      if (success) {
                        showToast("Mazo eliminado correctamente.", "success");
                      } else {
                        showToast(
                          "No se pudo eliminar el mazo. Inténtalo de nuevo.",
                          "error",
                        );
                      }
                      return success;
                    },
                  });
                }}
              />
            </div>
          </div>
        </Modal>
      )}
    </>
  );
};
