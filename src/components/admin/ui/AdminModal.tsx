"use client";

import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { createPortal } from "react-dom";
import clsx from "clsx";
import { IoCloseOutline } from "react-icons/io5";

const AdminModalPortal = ({ children }: { children: ReactNode }) => {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) return null;
  return createPortal(children, document.body);
};

export const modalLabelClass = "flex flex-col gap-1.5 text-xs font-medium text-six-mut";
export const modalSectionTitleClass = "text-sm font-semibold text-six-ink";
export const modalPrimaryButtonClass =
  "inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-six-vio px-4 text-sm font-semibold text-white transition hover:bg-six-vio/90 disabled:cursor-not-allowed disabled:opacity-50";
export const modalSecondaryButtonClass =
  "inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-slate-300 px-3 text-sm font-semibold text-six-ink transition hover:bg-six-ink/5 disabled:cursor-not-allowed disabled:opacity-50 dark:border-tournament-dark-border dark:hover:bg-white/10";
export const modalDangerButtonClass =
  "inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-red-300 px-3 text-sm font-semibold text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-red-500/40 dark:text-red-300 dark:hover:bg-red-900/20";
export const modalEmptyClass =
  "rounded-xl border border-dashed border-slate-200 p-4 text-center text-sm text-six-mut dark:border-tournament-dark-border";

type AdminModalProps = {
  eyebrow: string;
  title: string;
  description?: ReactNode;
  closeLabel: string;
  size?: "md" | "lg" | "xl";
  onClose: () => void;
  // Con onSubmit el panel es un formulario y el pie puede llevar el botón de envío.
  onSubmit?: () => void;
  footer?: ReactNode;
  children: ReactNode;
};

const MODAL_SIZES: Record<NonNullable<AdminModalProps["size"]>, string> = {
  md: "sm:max-w-lg",
  lg: "sm:max-w-2xl",
  xl: "sm:max-w-4xl",
};

// Marco común de los modales: cabecera y pie fijos, cuerpo con scroll propio.
// En móvil sube desde abajo y ocupa todo el ancho.
export const AdminModal = ({
  eyebrow,
  title,
  description,
  closeLabel,
  size = "md",
  onClose,
  onSubmit,
  footer,
  children,
}: AdminModalProps) => {
  const panelClass = clsx(
    "flex max-h-[calc(100dvh-1rem)] w-full animate-six-up flex-col overflow-hidden rounded-t-2xl border border-slate-200 bg-six-surface font-display shadow-2xl dark:border-tournament-dark-border sm:max-h-[calc(100dvh-3rem)] sm:rounded-2xl",
    MODAL_SIZES[size],
  );
  const content = (
    <>
      <header className="flex items-start justify-between gap-4 border-b border-slate-200 px-5 py-4 dark:border-tournament-dark-border">
        <div className="min-w-0">
          <p className="font-label text-[11px] uppercase tracking-[0.08em] text-six-mut">
            {eyebrow}
          </p>
          <h2 className="mt-1 truncate text-lg font-semibold tracking-tight text-six-ink">
            {title}
          </h2>
          {description && (
            <div className="mt-0.5 text-sm text-six-mut">{description}</div>
          )}
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label={closeLabel}
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-six-mut transition hover:bg-six-ink/5 hover:text-six-ink dark:hover:bg-white/10"
        >
          <IoCloseOutline className="h-5 w-5" />
        </button>
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-4">
        {children}
      </div>
      {footer && (
        <footer className="flex flex-wrap items-center justify-end gap-2 border-t border-slate-200 bg-six-paper px-5 py-3 dark:border-tournament-dark-border">
          {footer}
        </footer>
      )}
    </>
  );

  return (
    <AdminModalPortal>
      <div className="fixed inset-0 z-[9997] flex items-end justify-center bg-black/60 backdrop-blur-sm sm:items-center sm:p-6">
        {onSubmit ? (
          <form
            role="dialog"
            aria-modal="true"
            aria-label={title}
            className={panelClass}
            onSubmit={(event) => {
              event.preventDefault();
              onSubmit();
            }}
          >
            {content}
          </form>
        ) : (
          <div
            role="dialog"
            aria-modal="true"
            aria-label={title}
            className={panelClass}
          >
            {content}
          </div>
        )}
      </div>
    </AdminModalPortal>
  );
};
