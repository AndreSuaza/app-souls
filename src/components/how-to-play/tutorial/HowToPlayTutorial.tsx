"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import clsx from "clsx";
import { toAssetStorageUrl } from "@/utils/asset-path";
import { useFlipAnimation } from "@/hooks/useFlipAnimation";
import { PhysicalBoard } from "../board/PhysicalBoard";
import {
  ZONE_LABELS,
  type BoardSide,
  type BoardZoneId,
} from "../board/board-zones";
import { buildTimeline } from "./build-timeline";
import { TutorialAttackToken } from "./TutorialAttackToken";
import { TutorialCard } from "./TutorialCard";
import { TutorialDeckPile } from "./TutorialDeckPile";
import { TutorialDice } from "./TutorialDice";
import { TutorialBubble, type BubblePlacement } from "./TutorialBubble";
import { TutorialStartMenu } from "./TutorialStartMenu";
import { TutorialHandFan } from "./TutorialHandFan";
import { TutorialPlayerTag } from "./TutorialPlayerTag";
import { TutorialToolbar } from "./TutorialToolbar";
import { TUTORIAL_CARDS } from "./tutorial-cards";
import { TUTORIAL_CHAPTERS } from "./tutorial-script";
import type {
  BoardSnapshot,
  CardPlace,
  CardState,
  DeckKind,
} from "./tutorial-types";

const SIDES: BoardSide[] = ["own", "rival"];

const DECK_ZONES: Record<DeckKind, "mainDeck" | "soulDeck" | "limboDeck"> = {
  main: "mainDeck",
  soul: "soulDeck",
  limbo: "limboDeck",
};

const LIMBO_TOP_IMAGE = toAssetStorageUrl(TUTORIAL_CARDS.tezcatlipoca.image);

// Convierte el estado del paso en lo que se pinta dentro de cada zona.
const buildContents = (
  snapshot: BoardSnapshot,
): Partial<Record<BoardZoneId, ReactNode>> => {
  const contents: Partial<Record<BoardZoneId, ReactNode>> = {};
  const byPlace = new Map<string, CardState[]>();
  for (const card of snapshot.cards) {
    byPlace.set(card.place, [...(byPlace.get(card.place) ?? []), card]);
  }

  for (const side of SIDES) {
    for (const deck of Object.keys(DECK_ZONES) as DeckKind[]) {
      const count = snapshot.decks[side][deck];
      const zone = DECK_ZONES[deck];
      // Carta que vuelve al mazo (mulligan): se posa encima y se baraja.
      const returning = byPlace.get(`${side}:${zone}`)?.at(-1);
      if (count > 0) {
        contents[`${side}:${zone}`] = (
          <>
            <TutorialDeckPile
              label={ZONE_LABELS[zone]}
              count={count}
              // El mazo limbo es público: su carta de arriba va boca arriba.
              faceUpImage={deck === "limbo" ? LIMBO_TOP_IMAGE : undefined}
              flipped={side === "rival"}
              shuffling={Boolean(returning)}
            />
            {returning ? (
              <TutorialCard
                card={returning}
                flipped={side === "rival"}
                className="!absolute inset-0 motion-safe:animate-six-shuffle"
              />
            ) : null}
          </>
        );
      }
    }
  }

  for (const [place, cards] of byPlace) {
    if (place.endsWith(":hand") || place.endsWith("Deck")) continue;
    const zone = place as BoardZoneId;
    const side: BoardSide = place.startsWith("rival") ? "rival" : "own";
    const flipped = side === "rival";

    if (place.endsWith(":souls")) {
      contents[zone] = (
        <div className="flex h-full w-full items-center gap-1 p-1 sm:gap-2 sm:p-1.5">
          {cards.map((card) => (
            <TutorialCard
              key={card.id}
              card={card}
              flipped={flipped}
              // Girada mantiene su tamaño: su caja apaisada mide de alto lo
              // que la carta derecha mide de ancho.
              className={card.turned ? "h-[71.4%]" : "h-full"}
            />
          ))}
        </div>
      );
    } else if (place === "spells") {
      contents[zone] = (
        <div className="flex items-center gap-2">
          {cards.map((card) => (
            <TutorialCard
              key={card.id}
              card={card}
              className="w-10 sm:w-16 lg:w-20"
            />
          ))}
        </div>
      );
    } else if (place.includes(":combat-")) {
      // La unidad sube a la media casilla de combate y sobresale hacia su
      // propia casilla de campo, como una carta real sobre el tapete.
      contents[zone] = (
        <TutorialCard
          card={cards[cards.length - 1]}
          flipped={flipped}
          className={clsx(
            "!absolute inset-x-0 z-10",
            side === "own" ? "top-0" : "bottom-0",
          )}
        />
      );
    } else {
      contents[zone] = (
        <TutorialCard
          card={cards[cards.length - 1]}
          flipped={flipped}
          className="!absolute inset-0"
        />
      );
    }
  }

  // La ficha de ataque está en el lado de quien ataca este turno.
  if (snapshot.attacker) {
    contents[`${snapshot.attacker}:tokens`] = <TutorialAttackToken />;
  }

  if (snapshot.dice && !contents.spells) {
    contents.spells = <TutorialDice value={snapshot.dice} />;
  }

  return contents;
};

const readChapterFromHash = () => {
  const id = window.location.hash.replace(/^#/, "");
  return TUTORIAL_CHAPTERS.findIndex((chapter) => chapter.id === id);
};

// El cuadro de texto flota en la mitad de la mesa contraria a la zona de la
// que habla el paso, para no taparla.
const resolvePlacement = (
  highlight: CardPlace[],
  handVisible: boolean,
): BubblePlacement => {
  if (handVisible) return "top";
  const touchesCenter = highlight.some(
    (place) => place === "spells" || place.includes(":combat-"),
  );
  if (touchesCenter) return "bottom";
  const own = highlight.some((place) => place.startsWith("own"));
  const rival = highlight.some((place) => place.startsWith("rival"));
  if (own && !rival) return "top";
  if (rival && !own) return "bottom";
  return "center";
};

// Cámara sobre el tablero: escala y desplazamiento, este último como
// fracción del tamaño del tablero ya ampliado.
type Camera = { scale: number; x: number; y: number };

const FULL_CAMERA: Camera = { scale: 1, x: 0, y: 0 };

// En móvil el tablero ocupa todo el ancho y aun así las cartas quedan
// pequeñas: la cámara se acerca a la zona de la que habla cada paso.
const MOBILE_FOCUS_SCALE = 1.5;

// Parte del alto del tablero que ocupa un lado, con media zona de conjuros.
const SIDE_FRACTION = 0.53;

// Tutorial interactivo de /como-jugar: una partida guiada sobre el tablero
// físico que avanza con «Siguiente», sin que la persona mueva las cartas.
export const HowToPlayTutorial = () => {
  const timeline = useMemo(() => buildTimeline(TUTORIAL_CHAPTERS), []);
  const [index, setIndex] = useState(0);
  const [started, setStarted] = useState(false);
  const [menuOpen, setMenuOpen] = useState(true);
  const [bubbleHidden, setBubbleHidden] = useState(false);
  // Al entrar por un enlace directo no se anima: se muestra el estado tal cual.
  const [hasNavigated, setHasNavigated] = useState(false);
  // Elección manual de cámara; vale hasta que se cambia de paso.
  const [manualZoom, setManualZoom] = useState<boolean | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [canFullscreen, setCanFullscreen] = useState(false);
  // Escala con la que un lado del tablero llena la pantalla; 1 si no cabe más.
  const [sideScale, setSideScale] = useState(1);
  const [mobileFocus, setMobileFocus] = useState<Camera | null>(null);
  // Cámara con la que el tablero entero cabe en su marco en móvil.
  const [mobileFit, setMobileFit] = useState<Camera>(FULL_CAMERA);
  // Tamaño del marco del tablero; cambia al aparecer la mano o girar el móvil.
  const [frameSize, setFrameSize] = useState("");
  const [isSmallScreen, setIsSmallScreen] = useState(false);
  const sectionRef = useRef<HTMLElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const boardRef = useRef<HTMLDivElement | null>(null);

  const entry = timeline[index];
  const chapter = TUTORIAL_CHAPTERS[entry.chapterIndex];
  const { snapshot, step } = entry;

  const canZoom = sideScale > 1.08;
  const zoomSide: BoardSide | null =
    manualZoom === null
      ? (step.camera ?? null)
      : manualZoom
        ? (step.camera ?? "own")
        : null;
  const sideCamera: Camera =
    started && canZoom && zoomSide
      ? {
          scale: sideScale,
          x: 0,
          // Se desplaza para centrar en pantalla el lado elegido.
          y:
            (zoomSide === "own" ? -1 : 1) *
            (0.5 - SIDE_FRACTION / 2) *
            sideScale,
        }
      : FULL_CAMERA;
  // En móvil manda el enfoque a la zona resaltada, salvo que se pida ver todo.
  const camera: Camera = isSmallScreen
    ? mobileFocus && manualZoom !== false
      ? mobileFocus
      : mobileFit
    : sideCamera;
  const restScale = isSmallScreen ? mobileFit.scale : 1;

  useFlipAnimation(stageRef, index, hasNavigated);

  // Mide cuánto se puede acercar un lado del tablero sin salirse de pantalla.
  useEffect(() => {
    const stage = stageRef.current;
    const board = boardRef.current;
    if (!stage || !board) return;

    const measure = () => {
      const width = board.offsetWidth;
      const height = board.offsetHeight;
      setIsSmallScreen(window.innerWidth < 640);
      const frame = board.parentElement;
      if (frame) setFrameSize(`${frame.clientWidth}x${frame.clientHeight}`);
      if (!width || !height || window.innerWidth < 640) {
        setSideScale(1);
        return;
      }
      const next = Math.min(
        (stage.clientWidth - 16) / width,
        (stage.clientHeight - 16) / (height * SIDE_FRACTION),
      );
      setSideScale(Math.max(1, Math.round(next * 100) / 100));
    };

    const observer = new ResizeObserver(measure);
    observer.observe(stage);
    observer.observe(board);
    if (board.parentElement) observer.observe(board.parentElement);
    measure();
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    setCanFullscreen(document.fullscreenEnabled);
    const sync = () =>
      setIsFullscreen(document.fullscreenElement === sectionRef.current);
    document.addEventListener("fullscreenchange", sync);
    return () => document.removeEventListener("fullscreenchange", sync);
  }, []);

  const toggleFullscreen = () => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void sectionRef.current?.requestFullscreen().catch(() => undefined);
  };

  const goTo = useCallback(
    (nextIndex: number) => {
      const bounded = Math.max(0, Math.min(timeline.length - 1, nextIndex));
      setHasNavigated(true);
      setManualZoom(null);
      setIndex(bounded);

      // En pantallas pequeñas se acerca el tablero para verlo entero.
      const stage = stageRef.current;
      if (stage && window.innerWidth < 640) {
        const { top } = stage.getBoundingClientRect();
        if (top > 96) {
          stage.scrollIntoView({ block: "start", behavior: "smooth" });
        }
      }
    },
    [timeline.length],
  );

  const startAt = useCallback(
    (chapterIndex: number) => {
      setStarted(true);
      setMenuOpen(false);
      setBubbleHidden(false);
      goTo(timeline.findIndex((item) => item.chapterIndex === chapterIndex));
    },
    [goTo, timeline],
  );

  // Enlace directo a una parte del tutorial: /como-jugar#combate.
  useEffect(() => {
    const applyHash = () => {
      const chapterIndex = readChapterFromHash();
      if (chapterIndex < 0) return;
      setIndex(
        timeline.findIndex((item) => item.chapterIndex === chapterIndex),
      );
      setStarted(true);
      setMenuOpen(false);
    };
    applyHash();
    window.addEventListener("hashchange", applyHash);
    return () => window.removeEventListener("hashchange", applyHash);
  }, [timeline]);

  // La dirección refleja la parte actual sin llenar el historial.
  useEffect(() => {
    if (!hasNavigated) return;
    window.history.replaceState(null, "", `#${chapter.id}`);
  }, [chapter.id, hasNavigated]);

  const handleKeyDown = (event: React.KeyboardEvent<HTMLElement>) => {
    if (menuOpen) {
      if (event.key === "Escape" && started) setMenuOpen(false);
      return;
    }
    if (event.key === "ArrowRight") goTo(index + 1);
    if (event.key === "ArrowLeft") goTo(index - 1);
  };

  const contents = useMemo(() => buildContents(snapshot), [snapshot]);
  const highlight = started ? (step.highlight ?? []) : [];
  const boardHighlight = highlight.filter(
    (place): place is BoardZoneId => !place.endsWith(":hand"),
  );
  const handCards = (side: BoardSide) =>
    snapshot.cards.filter((card) => card.place === `${side}:hand`);
  const ownHand = handCards("own");
  // La mano solo se enseña en los pasos que hablan de ella.
  const handVisible =
    started &&
    ownHand.length > 0 &&
    (highlight.includes("own:hand") || Boolean(step.hand));
  const soulsOf = (side: BoardSide) => {
    const souls = snapshot.cards.filter(
      (card) => card.place === `${side}:souls`,
    );
    return {
      total: souls.length,
      available: souls.filter((card) => !card.turned).length,
    };
  };
  const roleOf = (side: BoardSide) =>
    snapshot.attacker === null
      ? null
      : snapshot.attacker === side
        ? "Atacante"
        : "Defensor";

  // Cámara en móvil: el tablero entero debe caber en su marco y, si el paso
  // resalta zonas, se acerca a ellas solo hasta donde quepan todas a la vez.
  const highlightKey = boardHighlight.join("|");
  useLayoutEffect(() => {
    const board = boardRef.current;
    const frame = board?.parentElement;
    if (!board || !frame || !isSmallScreen) {
      setMobileFocus(null);
      setMobileFit(FULL_CAMERA);
      return;
    }

    const boardWidth = board.offsetWidth;
    const boardHeight = board.offsetHeight;
    const frameWidth = frame.clientWidth;
    const frameHeight = frame.clientHeight;
    if (!boardWidth || !boardHeight || !frameWidth || !frameHeight) return;

    const fitScale = Math.min(
      1,
      frameWidth / boardWidth,
      frameHeight / boardHeight,
    );
    setMobileFit({ scale: fitScale, x: 0, y: 0 });

    if (started && !highlightKey && handVisible && fitScale < 1) {
      // El paso habla de la mano: en vez de encoger toda la mesa se deja a
      // tamaño real y se muestra tu lado, que es el que queda junto a ella.
      setMobileFocus({
        scale: 1,
        x: 0,
        y: -(boardHeight - frameHeight) / 2 / boardHeight,
      });
      return;
    }
    if (!started || !highlightKey) {
      setMobileFocus(null);
      return;
    }

    const boardRect = board.getBoundingClientRect();
    const scaleNow = boardRect.width / boardWidth || 1;
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const zone of highlightKey.split("|")) {
      const rect = board
        .querySelector<HTMLElement>(`[data-zone="${zone}"]`)
        ?.getBoundingClientRect();
      if (!rect || rect.width === 0) continue;
      minX = Math.min(minX, (rect.left - boardRect.left) / scaleNow);
      minY = Math.min(minY, (rect.top - boardRect.top) / scaleNow);
      maxX = Math.max(maxX, (rect.right - boardRect.left) / scaleNow);
      maxY = Math.max(maxY, (rect.bottom - boardRect.top) / scaleNow);
    }
    if (!Number.isFinite(minX)) {
      setMobileFocus(null);
      return;
    }

    // Margen alrededor de lo resaltado, para la flecha y el resplandor.
    const margin = 28;
    const scale = Math.max(
      fitScale,
      Math.min(
        MOBILE_FOCUS_SCALE,
        frameWidth / (maxX - minX + margin * 2),
        frameHeight / (maxY - minY + margin * 2),
      ),
    );
    // Desplazamiento que centra lo resaltado, sin dejar huecos en los bordes.
    const shift = (center: number, boardSize: number, frameSpan: number) => {
      const limit = Math.max(0, (boardSize * scale - frameSpan) / 2);
      const wanted = (boardSize / 2 - center) * scale;
      return Math.max(-limit, Math.min(limit, wanted)) / boardSize;
    };
    const focus: Camera = {
      scale,
      x: shift((minX + maxX) / 2, boardWidth, frameWidth),
      y: shift((minY + maxY) / 2, boardHeight, frameHeight),
    };
    // Si no hay nada que ganar acercándose, se queda en la vista completa.
    setMobileFocus(scale > fitScale * 1.05 ? focus : null);
  }, [highlightKey, isSmallScreen, started, index, frameSize, handVisible]);

  const focusCard = step.focus
    ? {
        id: step.focus,
        name: TUTORIAL_CARDS[step.focus].name,
        image: toAssetStorageUrl(TUTORIAL_CARDS[step.focus].image),
      }
    : undefined;

  const playerTag = (side: BoardSide, className: string) => (
    <TutorialPlayerTag
      side={side}
      role={roleOf(side)}
      handCount={handCards(side).length}
      souls={soulsOf(side)}
      say={step.say?.[side]}
      className={className}
    />
  );

  return (
    // La sección es oscura en los dos temas y ocupa toda la pantalla: es la
    // mesa de juego.
    <section
      ref={sectionRef}
      onKeyDown={handleKeyDown}
      className="dark relative overflow-x-clip bg-six-night bg-[radial-gradient(ellipse_at_center,rgb(116_34_255/0.3),transparent_70%)] font-display text-white"
    >
      <div
        ref={stageRef}
        className={clsx(
          // En móvil la mesa ocupa el alto de la pantalla: el tablero se centra
          // en el espacio libre y el cuadro de texto queda abajo.
          "relative flex h-[calc(100dvh-4.25rem)] min-h-[26rem] scroll-mt-16 flex-col px-1 py-1 sm:block sm:min-h-0 sm:overflow-hidden sm:p-0",
          isFullscreen
            ? "sm:h-dvh sm:[--stage-h:100dvh]"
            : "sm:h-[calc(100dvh-3.75rem)] sm:[--stage-h:calc(100dvh-3.75rem)]",
        )}
      >
        <TutorialToolbar
          subtitle={
            started
              ? `Parte ${entry.chapterIndex + 1} de ${TUTORIAL_CHAPTERS.length} · ${chapter.title}`
              : undefined
          }
          zoomed={camera.scale > restScale}
          canZoom={started && (canZoom || Boolean(mobileFocus))}
          isFullscreen={isFullscreen}
          canFullscreen={canFullscreen}
          onOpenMenu={() => setMenuOpen(true)}
          onToggleZoom={() => setManualZoom(!(camera.scale > restScale))}
          onToggleFullscreen={toggleFullscreen}
        />

        {/* En móvil los dos jugadores comparten una fila para no quitarle
            altura al tablero; desde tablet cada etiqueta va a su esquina. */}
        <div className="flex items-center justify-between sm:contents">
          {playerTag("own", "sm:absolute sm:bottom-3 sm:left-3 sm:z-20")}
          {playerTag("rival", "sm:absolute sm:right-3 sm:top-3 sm:z-20")}
        </div>

        {/* El tablero cabe entero en la altura de la pantalla; la cámara lo
            acerca cuando un paso solo habla de un lado. */}
        <div className="flex min-h-0 flex-1 items-center justify-center overflow-hidden rounded-2xl sm:h-full sm:flex-none sm:overflow-visible sm:rounded-none">
          <div
            ref={boardRef}
            data-camera-surface
            className="relative w-full transition-transform duration-700 ease-[cubic-bezier(.2,.9,.2,1)] motion-reduce:transition-none sm:w-[min(calc(100%-1rem),calc((var(--stage-h)-1.25rem)*1.085))]"
            style={{
              transform: `translate(${camera.x * 100}%, ${camera.y * 100}%) scale(${camera.scale})`,
            }}
          >
            <span
              data-zone="rival:hand"
              aria-hidden="true"
              className="pointer-events-none absolute left-1/2 top-0 h-8 w-6 -translate-x-1/2"
            />
            <PhysicalBoard
              highlight={boardHighlight}
              // Con el texto oculto se quita el velo: la idea es ver la mesa.
              spotlight={highlight.length > 0 && !bubbleHidden}
              sideLabels={started && Boolean(step.sides)}
              contents={contents}
              className="!max-w-none"
            />
            {handVisible ? null : (
              <span
                data-zone="own:hand"
                aria-hidden="true"
                className="pointer-events-none absolute bottom-0 left-1/2 h-8 w-6 -translate-x-1/2"
              />
            )}
          </div>
        </div>

        {handVisible ? (
          <TutorialHandFan
            cards={ownHand}
            focus={step.focus}
            select={step.select}
          />
        ) : null}

        {started ? (
          <TutorialBubble
            chapterTitle={chapter.title}
            stepNumber={index + 1}
            stepCount={timeline.length}
            text={step.text}
            placement={resolvePlacement(highlight, handVisible)}
            focusCard={focusCard}
            list={step.list}
            hidden={bubbleHidden}
            onToggleHidden={() => setBubbleHidden((value) => !value)}
            isFirst={index === 0}
            isLast={index === timeline.length - 1}
            onPrevious={() => goTo(index - 1)}
            onNext={() => goTo(index + 1)}
            onRestart={() => goTo(0)}
          />
        ) : null}
      </div>

      {menuOpen ? (
        <TutorialStartMenu
          chapters={TUTORIAL_CHAPTERS}
          currentChapter={started ? entry.chapterIndex : null}
          onStart={() => startAt(0)}
          onSelect={startAt}
          onClose={started ? () => setMenuOpen(false) : undefined}
        />
      ) : null}
    </section>
  );
};
