"use client";

import clsx from "clsx";
import { useState } from "react";
import { IoWarningOutline } from "react-icons/io5";
import { useBodyScrollLock } from "@/hooks/useBodyScrollLock";
import { useAlertConfirmationStore, useUIStore } from "@/store";

interface Props {
  className?: string;
}

export const ConfirmationModal = ({ className = "" }: Props) => {
  const {
    text,
    description,
    content,
    confirmText,
    confirmPlaceholder,
    confirmLabel,
    closeAlertConfirmation,
    runAction,
  } = useAlertConfirmationStore();
  const showLoading = useUIStore((state) => state.showLoading);
  const hideLoading = useUIStore((state) => state.hideLoading);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [confirmValue, setConfirmValue] = useState("");
  const hasTextConfirmation = !!confirmText;
  const normalizedConfirmText = confirmText?.trim().toUpperCase() ?? "";
  const normalizedConfirmValue = confirmValue.trim().toUpperCase();

  useBodyScrollLock();

  const handleConfirm = async () => {
    // Evita dobles confirmaciones antes de que el modal se cierre.
    if (isSubmitting) return;
    if (!!confirmText && normalizedConfirmValue !== normalizedConfirmText) return;
    setIsSubmitting(true);
    showLoading("Procesando confirmacion...");
    try {
      await runAction();
    } finally {
      hideLoading();
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[9998] flex items-center justify-center">
      {/* Overlay */}
      <div
        onClick={closeAlertConfirmation}
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
      />

      {/* Modal */}
      <div
        className={clsx(
          "relative w-[92%] rounded-xl border border-slate-200 bg-white p-6 shadow-2xl",
          "text-slate-900 dark:border-tournament-dark-border dark:bg-tournament-dark-surface dark:text-white space-y-4",
          hasTextConfirmation ? "max-w-lg" : "max-w-sm",
          className,
        )}
      >
        {hasTextConfirmation ? (
          <div className="space-y-5">
            <div className="space-y-2">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 shrink-0 aspect-square items-center justify-center rounded-full bg-red-100 text-red-600 dark:bg-red-500/20 dark:text-red-300">
                  <IoWarningOutline size={18} />
                </div>
                <p className="text-left text-lg font-semibold text-slate-900 dark:text-white">
                  {text}
                </p>
              </div>
              {description && (
                <p className="text-left text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  {description}
                </p>
              )}
            </div>

            {content}

            <div className="space-y-2">
              <p className="text-left text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                Escribe{" "}
                <span className="font-bold text-slate-800 dark:text-white">
                  &quot;{confirmText}&quot;
                </span>{" "}
                para confirmar
              </p>
              <input
                type="text"
                value={confirmValue}
                onChange={(event) => setConfirmValue(event.target.value.toUpperCase())}
                placeholder={confirmPlaceholder ?? confirmText}
                className={clsx(
                  "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm uppercase text-slate-900",
                  "focus:border-purple-400 focus:outline-none focus:ring-2 focus:ring-purple-200",
                  "dark:border-tournament-dark-border dark:bg-tournament-dark-muted dark:text-white dark:focus:ring-purple-500/30",
                )}
              />
            </div>
          </div>
        ) : (
          <>
            <p className="text-center text-lg font-semibold leading-snug text-slate-900 dark:text-white">
              {text}
            </p>

            {description && (
              <p className="mb-6 text-center text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                {description}
              </p>
            )}

            {content && <div className="mb-6">{content}</div>}
          </>
        )}

        <div
          className={clsx(
            "flex gap-3",
            hasTextConfirmation
              ? "flex-col-reverse sm:flex-row sm:justify-end"
              : "flex-col justify-center sm:flex-row",
          )}
        >
          <button
            onClick={closeAlertConfirmation}
            className="rounded-lg border border-slate-400 bg-white px-5 py-2 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-purple-400 hover:text-purple-600 dark:border-tournament-dark-border dark:bg-tournament-dark-muted dark:text-slate-200 dark:hover:text-purple-300"
          >
            Cancelar
          </button>

          <button
            onClick={handleConfirm}
            disabled={
              isSubmitting ||
              (!!confirmText && normalizedConfirmValue !== normalizedConfirmText)
            }
            className={clsx(
              "rounded-lg bg-purple-600 px-5 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-purple-500",
              isSubmitting && "cursor-not-allowed opacity-70",
              !!confirmText &&
                normalizedConfirmValue !== normalizedConfirmText &&
                "cursor-not-allowed opacity-70",
            )}
          >
            {confirmLabel ?? "Confirmar"}
          </button>
        </div>
      </div>
    </div>
  );
};
