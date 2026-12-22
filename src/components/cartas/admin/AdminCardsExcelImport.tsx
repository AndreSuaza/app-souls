"use client";

import {
  useId,
  useMemo,
  useState,
  useTransition,
  type ReactNode,
} from "react";
import { FiDownload, FiHelpCircle } from "react-icons/fi";
import {
  type ImportCardsFromExcelResult,
} from "@/actions/cards/import-cards-from-excel.action";
import { useAlertConfirmationStore, useToastStore, useUIStore } from "@/store";
import { AdminCardsOperationProgress } from "./AdminCardsOperationProgress";

const REQUIRED_COLUMNS = [
  "Producto",
  "Numeracion",
  "Codigo",
  "Coste / Costo",
  "Rareza",
  "Name / Nombre",
  "Tipo",
  "Rotacion",
];

const OPTIONAL_COLUMNS = [
  "Fuerza",
  "Defensa",
  "Arquetipo",
  "Precios",
  "Efecto",
  "Keyword",
];

const IMPORT_PROGRESS_STEPS = [
  { threshold: 20, message: "Preparando archivos para enviar al servidor..." },
  { threshold: 40, message: "Leyendo Excel y validando columnas..." },
  { threshold: 60, message: "Validando filas, referencias y conflictos..." },
  { threshold: 78, message: "Revisando ZIP y coincidencias de imagenes..." },
  { threshold: 92, message: "Convirtiendo y subiendo imagenes a R2..." },
  { threshold: 100, message: "Creando cartas y cerrando la importacion..." },
];

const getImportErrorMessage = (
  error: unknown,
  context = "enviar el Excel y el ZIP al servidor",
) => {
  const rawMessage = error instanceof Error ? error.message.trim() : "";
  const normalizedMessage = rawMessage.toLowerCase();

  if (!rawMessage || normalizedMessage.includes("unexpected response")) {
    return `No se pudo completar la importación al ${context}. El servidor devolvió una respuesta inesperada. Revisa que tu sesión de administrador siga activa y vuelve a intentarlo.`;
  }

  if (normalizedMessage.includes("failed to fetch") || normalizedMessage.includes("networkerror")) {
    return `No se pudo conectar con el servidor al ${context}. Comprueba tu conexión e inténtalo de nuevo.`;
  }

  return rawMessage;
};

const ImportHelpTooltip = ({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const tooltipId = useId();

  return (
    <span className="group relative inline-flex">
      <button
        type="button"
        aria-label={`Ayuda: ${label}`}
        aria-describedby={tooltipId}
        aria-expanded={isOpen}
        onClick={() => setIsOpen((current) => !current)}
        onBlur={() => setIsOpen(false)}
        className="inline-flex h-5 w-5 items-center justify-center rounded-full text-six-mut transition hover:bg-six-vio/20 hover:text-six-vio focus:outline-none focus:ring-2 focus:ring-six-vio dark:hover:bg-purple-500/15"
      >
        <FiHelpCircle className="h-4 w-4" aria-hidden="true" />
      </button>
      <span
        id={tooltipId}
        role="tooltip"
        className={`pointer-events-none absolute left-0 top-full z-30 mt-2 w-72 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-normal leading-relaxed text-slate-700 shadow-lg transition-opacity dark:border-tournament-dark-border dark:bg-tournament-dark-muted dark:text-slate-200 ${
          isOpen
            ? "visible opacity-100"
            : "invisible opacity-0 group-hover:visible group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100"
        }`}
      >
        {children}
      </span>
    </span>
  );
};

export const AdminCardsExcelImport = () => {
  const [file, setFile] = useState<File | null>(null);
  const [imagesZip, setImagesZip] = useState<File | null>(null);
  const [result, setResult] = useState<ImportCardsFromExcelResult | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isPending, startTransition] = useTransition();
  const showToast = useToastStore((state) => state.showToast);
  const showLoading = useUIStore((state) => state.showLoading);
  const hideLoading = useUIStore((state) => state.hideLoading);
  const openConfirmation = useAlertConfirmationStore(
    (state) => state.openAlertConfirmation,
  );

  const canSubmit = useMemo(
    () => !!file && !!imagesZip && !isPending && !isProcessing,
    [file, imagesZip, isPending, isProcessing],
  );

  const handleImport = () => {
    if (!file) {
      showToast("Selecciona un archivo .xlsx para continuar.", "error");
      return;
    }
    if (!imagesZip) {
      showToast("Selecciona un archivo .zip con las imagenes.", "error");
      return;
    }

    openConfirmation({
      text: "Confirmar importación de cartas",
      description:
        "Se validara el Excel y el ZIP completo. Si algo falla, no se creara ninguna carta ni imagen nueva en R2.",
      action: async () => {
        startTransition(async () => {
          try {
            setIsProcessing(true);
            setResult(null);
            showLoading("Validando Excel e imagenes...");

            const formData = new FormData();
            formData.append("file", file);
            formData.append("imagesZip", imagesZip);

            const response = await fetch("/api/admin/cards/import", {
              method: "POST",
              body: formData,
              credentials: "same-origin",
            });
            const contentType = response.headers.get("content-type") ?? "";
            const payload = contentType.includes("application/json")
              ? await response.json()
              : await response.text();

            if (!response.ok) {
              if (response.status === 403) {
                throw new Error(
                  "La importación fue rechazada porque la sesión de administrador no es válida o expiró. Inicia sesión nuevamente y vuelve a intentarlo.",
                );
              }

              if (response.status === 413) {
                throw new Error(
                  "Los archivos superan el límite permitido por el servidor. Reduce el tamaño del Excel o del ZIP de imágenes e inténtalo de nuevo.",
                );
              }

              const message =
                typeof payload === "object" && payload !== null && "message" in payload
                  ? String((payload as { message?: unknown }).message)
                  : typeof payload === "string" && payload.trim()
                    ? payload
                    : `No se pudo procesar la importación al ${"validar el Excel y el ZIP"}. El servidor devolvió HTTP ${response.status}.`;
              throw new Error(getImportErrorMessage(new Error(message), "validar el Excel y el ZIP"));
            }

            const result = payload as ImportCardsFromExcelResult;
            setResult(result);

            if (result.status === "conflict") {
              showToast(result.message, "error");
              return;
            }

            showToast(result.message, "success");
          } catch (error) {
            showToast(getImportErrorMessage(error), "error");
          } finally {
            setIsProcessing(false);
            hideLoading();
          }
        });

        return true;
      },
    });
  };

  return (
    <section className="space-y-4">
      <header className="space-y-2">
        <h1 className="text-2xl font-semibold tracking-tight text-six-ink">
          Importar cartas desde Excel
        </h1>
        <p className="text-sm text-six-mut">
          Carga un archivo .xlsx para registrar cartas usando la estructura
          oficial de importación.
        </p>
      </header>

      <article className="space-y-4 rounded-2xl border border-slate-200 bg-six-surface p-6 dark:border-tournament-dark-border">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2">
            <h2 className="text-base font-semibold text-six-ink">
              Estructura esperada
            </h2>
            <p className="text-sm text-six-mut">
              Se usara solamente la primera hoja del archivo. Las columnas deben
              mantener el nombre esperado.
            </p>
          </div>
          <a
            href="/admin/cartas/importar-cartas/plantilla"
            download="plantilla-cartas.xlsx"
            className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2 dark:focus:ring-offset-tournament-dark-surface"
          >
            <FiDownload className="h-4 w-4" aria-hidden="true" />
            Descargar plantilla
          </a>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div className="rounded-xl border border-slate-200 p-4 dark:border-tournament-dark-border">
            <p className="text-xs font-semibold uppercase tracking-wide text-six-mut">
              Obligatorias
            </p>
            <ul className="mt-2 space-y-1 text-sm text-six-ink">
              {REQUIRED_COLUMNS.map((column) => (
                <li key={column}>- {column}</li>
              ))}
            </ul>
          </div>

          <div className="rounded-xl border border-slate-200 p-4 dark:border-tournament-dark-border">
            <p className="text-xs font-semibold uppercase tracking-wide text-six-mut">
              Opcionales
            </p>
            <ul className="mt-2 space-y-1 text-sm text-six-ink">
              {OPTIONAL_COLUMNS.map((column) => (
                <li key={column}>- {column}</li>
              ))}
            </ul>
          </div>
        </div>

        <div className="space-y-3 rounded-xl border border-dashed border-slate-300 p-4 dark:border-tournament-dark-border">
          <div className="flex items-center gap-2">
            <label
              htmlFor="cards-excel-upload"
              className="block text-sm font-medium text-six-ink"
            >
              Archivo Excel (.xlsx)
            </label>
            <ImportHelpTooltip label="archivo Excel">
              Usa la primera hoja del archivo y conserva los encabezados de la
              plantilla. Completa las columnas obligatorias; Producto debe
              coincidir con un producto existente.
            </ImportHelpTooltip>
          </div>
          <input
            id="cards-excel-upload"
            type="file"
            accept=".xlsx"
            onChange={(event) => {
              const selected = event.target.files?.[0] ?? null;
              setFile(selected);
              setResult(null);
            }}
            className="w-full rounded-lg border border-slate-300 bg-six-surface px-3 py-2 text-sm text-six-ink dark:border-tournament-dark-border dark:bg-white/5"
          />
          {file && (
            <p className="text-xs text-six-mut">
              Archivo seleccionado:{" "}
              <span className="font-medium">{file.name}</span>
            </p>
          )}
          <div className="flex items-center gap-2">
            <label
              htmlFor="cards-images-zip-upload"
              className="block text-sm font-medium text-six-ink"
            >
              ZIP de imagenes (.zip)
            </label>
            <ImportHelpTooltip label="ZIP de imágenes">
              Incluye una imagen por carta, sin carpetas adicionales. El nombre
              debe seguir el formato Codigo-Numeracion-IDD, por ejemplo
              OYT-001-5414.webp. Se aceptan .webp, .png, .jpg, .jpeg y .avif.
            </ImportHelpTooltip>
          </div>
          <input
            id="cards-images-zip-upload"
            type="file"
            accept=".zip"
            onChange={(event) => {
              const selected = event.target.files?.[0] ?? null;
              setImagesZip(selected);
              setResult(null);
            }}
            className="w-full rounded-lg border border-slate-300 bg-six-surface px-3 py-2 text-sm text-six-ink dark:border-tournament-dark-border dark:bg-white/5"
          />
          {imagesZip && (
            <p className="text-xs text-six-mut">
              ZIP seleccionado:{" "}
              <span className="font-medium">{imagesZip.name}</span>
            </p>
          )}
          <button
            type="button"
            onClick={handleImport}
            disabled={!canSubmit}
            className="inline-flex items-center rounded-lg bg-six-vio px-4 py-2 text-sm font-semibold text-white transition hover:bg-six-vio/90 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isProcessing || isPending ? "Importando..." : "Importar cartas"}
          </button>

          <AdminCardsOperationProgress
            isActive={isProcessing || isPending}
            title="Importacion en progreso"
            steps={IMPORT_PROGRESS_STEPS}
          />
        </div>
      </article>

      {result && (
        <article className="space-y-4 rounded-2xl border border-slate-200 bg-six-surface p-6 dark:border-tournament-dark-border">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-semibold text-six-ink">
              Resultado de importación
            </h2>
            <span
              className={`rounded-full px-3 py-1 text-xs font-semibold ${
                result.status === "success"
                  ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-600/20 dark:text-emerald-200"
                  : "bg-red-100 text-red-700 dark:bg-red-600/20 dark:text-red-200"
              }`}
            >
              {result.status === "success" ? "Completado" : "Conflicto"}
            </span>
          </div>

          <p className="text-sm text-six-mut">
            {result.message}
          </p>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-slate-200 p-3 dark:border-tournament-dark-border">
              <p className="text-xs uppercase tracking-wide text-six-mut">
                Filas leidas
              </p>
              <p className="mt-1 text-xl font-semibold text-six-ink">
                {result.summary.rowsRead}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 p-3 dark:border-tournament-dark-border">
              <p className="text-xs uppercase tracking-wide text-six-mut">
                Filas validas
              </p>
              <p className="mt-1 text-xl font-semibold text-six-ink">
                {result.summary.validRows}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 p-3 dark:border-tournament-dark-border">
              <p className="text-xs uppercase tracking-wide text-six-mut">
                Insertadas
              </p>
              <p className="mt-1 text-xl font-semibold text-six-ink">
                {result.summary.insertedRows}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 p-3 dark:border-tournament-dark-border">
              <p className="text-xs uppercase tracking-wide text-six-mut">
                Invalidas
              </p>
              <p className="mt-1 text-xl font-semibold text-six-ink">
                {result.summary.invalidRows}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 p-3 dark:border-tournament-dark-border">
              <p className="text-xs uppercase tracking-wide text-six-mut">
                Imagenes leidas
              </p>
              <p className="mt-1 text-xl font-semibold text-six-ink">
                {result.summary.imagesRead}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 p-3 dark:border-tournament-dark-border">
              <p className="text-xs uppercase tracking-wide text-six-mut">
                Imagenes OK
              </p>
              <p className="mt-1 text-xl font-semibold text-six-ink">
                {result.summary.matchedImages}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 p-3 dark:border-tournament-dark-border">
              <p className="text-xs uppercase tracking-wide text-six-mut">
                Subidas R2
              </p>
              <p className="mt-1 text-xl font-semibold text-six-ink">
                {result.summary.uploadedImages}
              </p>
            </div>
          </div>

          {result.conflictCodes.length > 0 && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-500/40 dark:bg-red-900/20 dark:text-red-200">
              <p className="font-semibold">Codes en conflicto</p>
              <ul className="mt-2 space-y-1">
                {result.conflictCodes.map((code) => (
                  <li key={code}>- {code}</li>
                ))}
              </ul>
            </div>
          )}

          {result.imageErrors.length > 0 && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-500/40 dark:bg-red-900/20 dark:text-red-200">
              <p className="font-semibold">Errores de imagenes</p>
              <ul className="mt-2 space-y-1">
                {result.imageErrors.map((error) => (
                  <li key={error}>- {error}</li>
                ))}
              </ul>
            </div>
          )}

          {result.importedCards.length > 0 && (
            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-six-ink">
                Cartas importadas
              </h3>

              <div className="max-h-96 overflow-auto rounded-xl border border-slate-200 dark:border-tournament-dark-border">
                <table className="min-w-full divide-y divide-slate-200 text-sm dark:divide-tournament-dark-border">
                  <thead className="bg-six-ink/5 dark:bg-white/5">
                    <tr>
                      <th className="px-3 py-2 text-left font-semibold text-six-mut">
                        Code
                      </th>
                      <th className="px-3 py-2 text-left font-semibold text-six-mut">
                        IDD
                      </th>
                      <th className="px-3 py-2 text-left font-semibold text-six-mut">
                        Carta
                      </th>
                      <th className="px-3 py-2 text-left font-semibold text-six-mut">
                        Producto
                      </th>
                      <th className="px-3 py-2 text-left font-semibold text-six-mut">
                        R2
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-tournament-dark-border">
                    {result.importedCards.map((card) => (
                      <tr key={`${card.code}-${card.idd}`}>
                        <td className="px-3 py-2 text-six-ink">
                          {card.code}
                        </td>
                        <td className="px-3 py-2 text-six-ink">
                          {card.idd}
                        </td>
                        <td className="px-3 py-2 text-six-ink">
                          {card.name}
                        </td>
                        <td className="px-3 py-2 text-six-ink">
                          {card.product}
                        </td>
                        <td className="px-3 py-2 text-six-ink">
                          {card.imageKey}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {result.invalidRows.length > 0 && (
            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-six-ink">
                Filas invalidas
              </h3>

              <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-tournament-dark-border">
                <table className="min-w-full divide-y divide-slate-200 text-sm dark:divide-tournament-dark-border">
                  <thead className="bg-six-ink/5 dark:bg-white/5">
                    <tr>
                      <th className="px-3 py-2 text-left font-semibold text-six-mut">
                        Fila
                      </th>
                      <th className="px-3 py-2 text-left font-semibold text-six-mut">
                        Code generado
                      </th>
                      <th className="px-3 py-2 text-left font-semibold text-six-mut">
                        Carta
                      </th>
                      <th className="px-3 py-2 text-left font-semibold text-six-mut">
                        Motivos
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-tournament-dark-border">
                    {result.invalidRows.map((invalidRow) => (
                      <tr
                        key={`${invalidRow.rowNumber}-${invalidRow.name ?? "row"}`}
                      >
                        <td className="px-3 py-2 text-six-ink">
                          {invalidRow.rowNumber}
                        </td>
                        <td className="px-3 py-2 text-six-ink">
                          {invalidRow.generatedCode ?? "-"}
                        </td>
                        <td className="px-3 py-2 text-six-ink">
                          {invalidRow.name ?? "-"}
                        </td>
                        <td className="px-3 py-2 text-six-ink">
                          {invalidRow.reasons.join(" | ")}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </article>
      )}
    </section>
  );
};
