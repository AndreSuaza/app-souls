import clsx from "clsx";
import {
  IoContractOutline,
  IoExpandOutline,
  IoListOutline,
  IoScanOutline,
  IoSearchOutline,
} from "react-icons/io5";

type Props = {
  // Parte actual, cuando el tutorial ya empezó.
  subtitle?: string;
  zoomed: boolean;
  // Si hay algo que acercar o alejar en este paso.
  canZoom: boolean;
  isFullscreen: boolean;
  canFullscreen: boolean;
  onOpenMenu: () => void;
  onToggleZoom: () => void;
  onToggleFullscreen: () => void;
};

const buttonClassName =
  "inline-flex h-8 items-center gap-1.5 rounded-full bg-black/45 px-2.5 text-xs font-bold sm:h-9 sm:px-3 sm:text-sm text-white backdrop-blur transition duration-200 hover:-translate-y-0.5 hover:bg-six-vio hover:shadow-[0_6px_16px_rgb(116_34_255/0.45)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white active:translate-y-0";

// Título y controles de la mesa: abrir el menú de partes, acercar o alejar la
// cámara y pasar a pantalla completa.
export const TutorialToolbar = ({
  subtitle,
  zoomed,
  canZoom,
  isFullscreen,
  canFullscreen,
  onOpenMenu,
  onToggleZoom,
  onToggleFullscreen,
}: Props) => (
  <div className="mb-1 flex min-w-0 items-center justify-between gap-2 px-1 sm:absolute sm:mb-0 sm:left-3 sm:top-3 sm:z-20 sm:flex-col sm:items-start sm:px-0">
    <div className="flex min-w-0 items-baseline gap-1.5 sm:block sm:rounded-2xl sm:bg-black/45 sm:px-3.5 sm:py-2 sm:backdrop-blur">
      <h1
        className={clsx(
          "shrink-0 text-sm font-extrabold tracking-[-0.02em] sm:text-xl lg:text-2xl",
          // En móvil, con el tutorial en marcha, basta la parte actual.
          subtitle && "sr-only sm:not-sr-only",
        )}
      >
        Aprende a jugar
      </h1>
      {subtitle ? (
        <p className="truncate text-xs font-semibold text-white sm:font-normal sm:text-white/70">
          {subtitle}
        </p>
      ) : null}
    </div>

    <div className="flex shrink-0 items-center gap-1.5">
      <button type="button" onClick={onOpenMenu} className={buttonClassName}>
        <IoListOutline className="h-4 w-4" aria-hidden="true" />
        Partes
      </button>
      {canZoom ? (
        <button
          type="button"
          onClick={onToggleZoom}
          className={buttonClassName}
          aria-pressed={zoomed}
          title={zoomed ? "Ver el tablero completo" : "Acercar tu lado"}
        >
          {zoomed ? (
            <IoScanOutline className="h-4 w-4" aria-hidden="true" />
          ) : (
            <IoSearchOutline className="h-4 w-4" aria-hidden="true" />
          )}
          <span className="hidden lg:inline">
            {zoomed ? "Ver todo" : "Acercar"}
          </span>
          <span className="sr-only lg:hidden">
            {zoomed ? "Ver el tablero completo" : "Acercar tu lado"}
          </span>
        </button>
      ) : null}
      {canFullscreen ? (
        <button
          type="button"
          onClick={onToggleFullscreen}
          className={buttonClassName}
          aria-pressed={isFullscreen}
          title={
            isFullscreen ? "Salir de pantalla completa" : "Pantalla completa"
          }
        >
          {isFullscreen ? (
            <IoContractOutline className="h-4 w-4" aria-hidden="true" />
          ) : (
            <IoExpandOutline className="h-4 w-4" aria-hidden="true" />
          )}
          <span className="sr-only">
            {isFullscreen ? "Salir de pantalla completa" : "Pantalla completa"}
          </span>
        </button>
      ) : null}
    </div>
  </div>
);
