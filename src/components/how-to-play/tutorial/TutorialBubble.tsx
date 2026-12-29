import Image from "next/image";
import Link from "next/link";
import clsx from "clsx";
import {
  IoArrowBack,
  IoArrowForward,
  IoChatboxEllipsesOutline,
  IoEyeOffOutline,
  IoGameControllerOutline,
  IoRefresh,
} from "react-icons/io5";

export type BubblePlacement = "top" | "center" | "bottom";

type CardPreview = { id: string; name: string; image: string };

type Props = {
  chapterTitle: string;
  stepNumber: number;
  stepCount: number;
  text: string;
  // Dónde flota sobre la mesa en pantallas medianas y grandes.
  placement: BubblePlacement;
  // Carta de la que habla el paso, para poder leerla.
  focusCard?: CardPreview;
  // Lista corta bajo el texto, por ejemplo las acciones posibles.
  list?: string[];
  // Oculto deja solo una píldora con los controles, para ver la mesa entera.
  hidden: boolean;
  onToggleHidden: () => void;
  isFirst: boolean;
  isLast: boolean;
  onPrevious: () => void;
  onNext: () => void;
  onRestart: () => void;
};

const SIMULATOR_URL = "https://simulador.soulsinxtinction.com";

const primaryButtonClass =
  "inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-lg bg-six-vio px-3 text-sm font-bold text-white transition hover:bg-six-vio/90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white";
const secondaryButtonClass =
  "inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-white/10 px-3 text-sm font-bold text-white transition hover:bg-white/20 disabled:cursor-not-allowed disabled:opacity-40";
const iconButtonClass =
  "grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-white/10 text-white transition hover:bg-white/20 disabled:cursor-not-allowed disabled:opacity-40";

// Desde tablet el cuadro flota sobre la mesa; arriba o abajo se corre un poco
// a la derecha para no tapar la primera columna, donde suele estar la acción.
const placementClassName: Record<BubblePlacement, string> = {
  top: "sm:bottom-auto sm:left-[calc(50%+3rem)] sm:top-3",
  center: "sm:bottom-auto sm:left-1/2 sm:top-1/2 sm:-translate-y-1/2",
  bottom: "sm:bottom-3 sm:left-[calc(50%+3rem)]",
};

const shellClassName =
  "sticky bottom-1 z-30 mt-1 border border-white/15 bg-[#1d0b38]/95 shadow-[0_14px_32px_rgb(0_0_0/0.55)] backdrop-blur-md sm:absolute sm:mt-0 sm:-translate-x-1/2";

// Cuadro de texto del tutorial, pequeño como los del simulador. En móvil va
// bajo el tablero, pegado al borde inferior, porque encima lo taparía.
export const TutorialBubble = ({
  chapterTitle,
  stepNumber,
  stepCount,
  text,
  placement,
  focusCard,
  list = [],
  hidden,
  onToggleHidden,
  isFirst,
  isLast,
  onPrevious,
  onNext,
  onRestart,
}: Props) => {
  if (hidden) {
    return (
      <div
        role="group"
        aria-label="Controles del tutorial"
        className={clsx(
          shellClassName,
          "flex items-center gap-1.5 rounded-full p-1.5 sm:bottom-3 sm:left-1/2",
        )}
      >
        <button
          type="button"
          onClick={onPrevious}
          disabled={isFirst}
          className={clsx(iconButtonClass, "rounded-full")}
          aria-label="Paso anterior"
          title="Paso anterior"
        >
          <IoArrowBack aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={onToggleHidden}
          className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-full bg-white/10 px-3.5 text-sm font-bold text-white transition hover:bg-white/20"
        >
          <IoChatboxEllipsesOutline aria-hidden="true" />
          Mostrar texto
          <span className="font-label text-[10px] tabular-nums text-white/60">
            {stepNumber}/{stepCount}
          </span>
        </button>
        <button
          type="button"
          onClick={onNext}
          disabled={isLast}
          className={clsx(
            iconButtonClass,
            "rounded-full bg-six-vio hover:bg-six-vio/90",
          )}
          aria-label="Paso siguiente"
          title="Paso siguiente"
        >
          <IoArrowForward aria-hidden="true" />
        </button>
      </div>
    );
  }

  return (
    <section
      aria-label="Guía del paso actual"
      className={clsx(
        shellClassName,
        "rounded-xl p-2.5 sm:w-[min(72%,21rem)] sm:p-3",
        placementClassName[placement],
      )}
    >
      <div className="flex items-center justify-between gap-2 font-label text-[10px] uppercase tracking-[0.08em] text-white/60">
        <span className="truncate text-six-yel">{chapterTitle}</span>
        <span className="flex shrink-0 items-center gap-1.5 tabular-nums">
          {stepNumber} / {stepCount}
          <button
            type="button"
            onClick={onToggleHidden}
            className="grid h-6 w-6 place-items-center rounded-md text-white/70 transition hover:bg-white/15 hover:text-white"
            aria-label="Ocultar el texto para ver el tablero"
            title="Ocultar el texto para ver el tablero"
          >
            <IoEyeOffOutline className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </span>
      </div>

      <div className="mt-1 flex items-start gap-2.5">
        {focusCard ? (
          <div
            key={focusCard.image}
            className="relative aspect-[5/7] w-14 shrink-0 sm:w-[4.5rem] overflow-hidden rounded-[7%/5%] ring-1 ring-black/40 motion-safe:animate-six-up"
          >
            <Image
              src={focusCard.image}
              alt={focusCard.name}
              fill
              sizes="120px"
              className="object-cover"
            />
          </div>
        ) : null}
        <p
          aria-live="polite"
          className="min-w-0 flex-1 text-[12.5px] leading-snug text-white/90 sm:text-sm sm:leading-snug"
        >
          {text}
        </p>
      </div>

      {list.length > 0 ? (
        <ol className="mt-2 grid gap-1">
          {list.map((item, index) => (
            <li
              key={item}
              className="flex items-center gap-2 rounded-lg bg-white/[0.07] px-2 py-1 text-[13px] font-semibold text-white motion-safe:animate-six-up"
              style={{ animationDelay: `${index * 0.12}s` }}
            >
              <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-six-vio text-[11px] font-bold tabular-nums">
                {index + 1}
              </span>
              {item}
            </li>
          ))}
        </ol>
      ) : null}

      {isLast ? (
        <div className="mt-2.5 grid gap-1.5">
          <a
            href={SIMULATOR_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-10 items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-six-yel px-4 text-sm font-extrabold text-six-night shadow-six-btn transition hover:brightness-105 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            <IoGameControllerOutline className="h-4 w-4" aria-hidden="true" />
            Practicar en el simulador
          </a>
          <div className="grid grid-cols-2 gap-1.5">
            <Link
              href="/productos"
              className={clsx(secondaryButtonClass, "whitespace-nowrap")}
            >
              Ver productos
            </Link>
            <button
              type="button"
              onClick={onRestart}
              className={clsx(secondaryButtonClass, "whitespace-nowrap")}
            >
              <IoRefresh aria-hidden="true" />
              Repetir
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-2 flex gap-1.5 sm:mt-2.5">
          <button
            type="button"
            onClick={onPrevious}
            disabled={isFirst}
            className={iconButtonClass}
            aria-label="Paso anterior"
            title="Paso anterior"
          >
            <IoArrowBack aria-hidden="true" />
          </button>
          <button type="button" onClick={onNext} className={primaryButtonClass}>
            Siguiente
            <IoArrowForward aria-hidden="true" />
          </button>
        </div>
      )}
    </section>
  );
};
