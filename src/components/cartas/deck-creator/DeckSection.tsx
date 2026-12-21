import type { ReactNode } from "react";
import clsx from "clsx";
import { IoChevronDownOutline, IoChevronUpOutline } from "react-icons/io5";

interface Props {
  title: string;
  count: number;
  isOpen: boolean;
  ariaLabel: string;
  onToggle: () => void;
  containerClassName: string;
  headerClassName: string;
  titleClassName: string;
  chevronClassName: string;
  countClassName: string;
  titleWrapperClassName: string;
  bodyClassName: string;
  headerActions?: ReactNode;
  headerActionsClassName?: string;
  children: ReactNode;
}

export function DeckSection({
  title,
  count,
  isOpen,
  ariaLabel,
  onToggle,
  containerClassName,
  headerClassName,
  titleClassName,
  chevronClassName,
  countClassName,
  titleWrapperClassName,
  bodyClassName,
  headerActions,
  headerActionsClassName,
  children,
}: Props) {
  return (
    <section className={clsx("relative", containerClassName)}>
      <button
        type="button"
        onClick={onToggle}
        className={headerClassName}
        aria-label={ariaLabel}
      >
        <div
          className={clsx(
            titleWrapperClassName,
            // Reserva el espacio del botón de ordenar y la flecha, que van encima.
            headerActions ? "pr-14" : "pr-6",
          )}
        >
          <span className={clsx("shrink-0", titleClassName)}>{title}</span>
          <span className={countClassName}>{count}</span>
        </div>
        {isOpen ? (
          <IoChevronUpOutline
            className={clsx("absolute right-2 top-2 h-4 w-4", chevronClassName)}
          />
        ) : (
          <IoChevronDownOutline
            className={clsx("absolute right-2 top-2 h-4 w-4", chevronClassName)}
          />
        )}
      </button>

      {headerActions && (
        <div
          className={clsx(
            "absolute right-8 top-2 z-10",
            headerActionsClassName,
          )}
        >
          {headerActions}
        </div>
      )}

      <div className={bodyClassName}>{children}</div>
    </section>
  );
}
