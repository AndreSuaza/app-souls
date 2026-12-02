"use client";

import { useEffect, useState } from "react";
import { IoClose, IoCloudUploadOutline, IoImageOutline } from "react-icons/io5";
import { useBodyScrollLock } from "@/hooks/useBodyScrollLock";
import { toAssetStorageUrl } from "@/utils/asset-path";

type Props = {
  open: boolean;
  existingProofImage?: string | null;
  onClose: () => void;
  onConfirm: (file: File | null) => Promise<void>;
};

export const FinalizeTournamentModal = ({
  open,
  existingProofImage,
  onClose,
  onConfirm,
}: Props) => {
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  useBodyScrollLock(open);

  useEffect(() => {
    if (!open) {
      setFile(null);
      setPreviewUrl(null);
      return;
    }

    if (!file) {
      setPreviewUrl(null);
      return;
    }

    const objectUrl = URL.createObjectURL(file);
    setPreviewUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [file, open]);

  if (!open) return null;

  const preview = previewUrl ?? (existingProofImage ? toAssetStorageUrl(existingProofImage) : null);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    await onConfirm(file);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-lg rounded-2xl border border-tournament-dark-accent bg-white p-6 shadow-2xl dark:border-tournament-dark-border dark:bg-tournament-dark-surface"
      >
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-[0.28em] text-amber-600 dark:text-amber-300">
              Comprobante obligatorio
            </p>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">
              Finalizar torneo
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-300">
              Sube una foto que confirme que el torneo se realizó antes de cerrarlo.
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              La foto se cargará únicamente después de confirmar el cierre.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-tournament-dark-accent p-2 text-slate-500 transition hover:text-slate-900 dark:border-tournament-dark-border dark:text-slate-300 dark:hover:text-white"
            aria-label="Cerrar modal"
          >
            <IoClose size={20} />
          </button>
        </div>

        <label className="mt-6 flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-indigo-400 bg-indigo-50 px-4 py-4 text-sm font-semibold text-indigo-700 transition hover:bg-indigo-100 dark:border-indigo-400/60 dark:bg-indigo-950/20 dark:text-indigo-200 dark:hover:bg-indigo-950/40">
          <IoCloudUploadOutline size={20} />
          {file ? file.name : existingProofImage ? "Reemplazar comprobante" : "Seleccionar foto"}
          <input
            type="file"
            accept="image/*"
            className="sr-only"
            onChange={(event) => {
              setFile(event.target.files?.[0] ?? null);
              event.currentTarget.value = "";
            }}
          />
        </label>

        {preview ? (
          <div className="mt-4 overflow-hidden rounded-xl border border-slate-200 bg-slate-50 dark:border-tournament-dark-border dark:bg-tournament-dark-muted">
            <img
              src={preview}
              alt="Vista previa del comprobante"
              className="max-h-64 w-full object-contain"
            />
          </div>
        ) : (
          <div className="mt-4 flex items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 px-4 py-8 text-sm text-slate-500 dark:border-tournament-dark-border dark:text-slate-300">
            <IoImageOutline />
            Selecciona una imagen para continuar.
          </div>
        )}

        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-tournament-dark-accent px-4 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-100 dark:border-tournament-dark-border dark:text-slate-300 dark:hover:bg-tournament-dark-muted"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={!file && !existingProofImage}
            className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:bg-red-300"
          >
            Aceptar
          </button>
        </div>
      </form>
    </div>
  );
};
