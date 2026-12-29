import { IoCloseOutline, IoPlay } from "react-icons/io5";
import type { TutorialChapter } from "./tutorial-types";

type Props = {
  chapters: TutorialChapter[];
  // Parte en curso cuando el menú se abre a mitad del tutorial.
  currentChapter: number | null;
  onStart: () => void;
  onSelect: (chapterIndex: number) => void;
  // Solo existe cuando el tutorial ya empezó: cierra el menú y sigue.
  onClose?: () => void;
};

// Menú del tutorial: empezar la partida guiada completa o ir directo a una
// parte. Cubre el tablero hasta que la persona elige.
export const TutorialStartMenu = ({
  chapters,
  currentChapter,
  onStart,
  onSelect,
  onClose,
}: Props) => (
  <div className="absolute inset-0 z-30 flex items-start justify-center overflow-y-auto bg-six-night/85 p-3 backdrop-blur-sm motion-safe:animate-six-veil sm:items-center sm:p-6">
    <div
      role="dialog"
      aria-modal="false"
      aria-labelledby="tutorial-menu-title"
      className="relative w-full max-w-xl rounded-3xl border border-white/15 bg-[#1d0b38] p-5 shadow-[0_24px_60px_rgb(0_0_0/0.6)] motion-safe:animate-six-up sm:p-7"
    >
      {onClose ? (
        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar el menú y seguir"
          className="absolute right-3 top-3 grid h-9 w-9 place-items-center rounded-full bg-white/10 text-white transition hover:bg-white/20"
        >
          <IoCloseOutline className="h-5 w-5" aria-hidden="true" />
        </button>
      ) : null}

      <p className="font-label text-[11px] uppercase tracking-[0.1em] text-six-yel">
        Tutorial interactivo
      </p>
      <h2
        id="tutorial-menu-title"
        className="mt-1 text-3xl font-extrabold tracking-[-0.03em] text-white sm:text-4xl"
      >
        Aprende a jugar
      </h2>
      <p className="mt-2 text-sm leading-relaxed text-white/75 sm:text-base">
        Una partida guiada sobre el tablero. Tú solo pulsas «Siguiente» y la
        mesa se mueve sola.
      </p>

      <button
        type="button"
        onClick={onStart}
        className="mt-4 inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-six-yel px-5 text-base font-extrabold text-six-night shadow-six-btn transition hover:brightness-105 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
      >
        <IoPlay aria-hidden="true" />
        {onClose
          ? "Empezar desde el principio"
          : "Empezar el tutorial completo"}
      </button>

      <h3 className="mt-5 font-label text-[11px] uppercase tracking-[0.1em] text-white/60">
        O ve directo a una parte
      </h3>
      <ol className="mt-2 grid gap-1.5 sm:grid-cols-2">
        {chapters.map((chapter, index) => (
          <li key={chapter.id}>
            <button
              type="button"
              onClick={() => onSelect(index)}
              aria-current={index === currentChapter ? "step" : undefined}
              className="flex w-full items-center gap-2.5 rounded-xl bg-white/[0.07] px-3 py-2 text-left text-sm font-semibold text-white transition hover:bg-white/15 aria-[current=step]:bg-six-vio"
            >
              <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-white/15 text-xs font-bold tabular-nums">
                {index + 1}
              </span>
              <span className="min-w-0 flex-1 truncate">{chapter.title}</span>
              <span className="shrink-0 text-xs font-normal tabular-nums text-white/50">
                {chapter.steps.length} pasos
              </span>
            </button>
          </li>
        ))}
      </ol>
    </div>
  </div>
);
