"use client";

import { useState, type FormEvent } from "react";
import { IoCopyOutline } from "react-icons/io5";
import { getAvailableCardNumbersAction } from "@/actions/cards/get-available-card-numbers.action";
import { MAX_CARD_NUMBER } from "@/logic/card-numbering";
import { useToastStore } from "@/store";

const DEFAULT_QUANTITY = "100";

const formatRange = (range: string[]) =>
  range.length === 1 ? range[0] : `${range[0]} - ${range[range.length - 1]}`;

export const AdminCardNumbering = () => {
  const [quantity, setQuantity] = useState(DEFAULT_QUANTITY);
  const [ranges, setRanges] = useState<string[][]>([]);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const showToast = useToastStore((state) => state.showToast);
  const numbers = ranges.flat();

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsLoading(true);
    setError("");
    setRanges([]);

    try {
      const result = await getAvailableCardNumbersAction({
        quantity: Number(quantity),
      });
      if (result.ok) setRanges(result.ranges);
      else setError(result.message);
    } catch {
      setError("No se pudo consultar la numeración. Inténtalo nuevamente.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(numbers.join("\n"));
      showToast("Números copiados.", "success");
    } catch {
      showToast("No se pudieron copiar los números.", "error");
    }
  };

  return (
    <section className="space-y-6">
      <header className="space-y-2">
        <h1 className="text-2xl font-semibold text-slate-900 dark:text-white">
          Numeración disponible
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Encuentra números que ninguna carta está usando. Serán consecutivos si
          hay un hueco suficiente; si no, se combinan varios. No quedan
          reservados: siguen libres hasta que crees las cartas.
        </p>
      </header>

      <form
        onSubmit={handleSubmit}
        className="space-y-3 rounded-2xl border border-tournament-dark-accent bg-white p-6 shadow-sm dark:border-tournament-dark-border dark:bg-tournament-dark-surface"
      >
        <label
          htmlFor="card-numbering-quantity"
          className="block text-sm font-medium text-slate-700 dark:text-slate-200"
        >
          ¿Cuántos números necesitas?
        </label>
        <div className="flex flex-col gap-3 sm:flex-row">
          <input
            id="card-numbering-quantity"
            type="number"
            inputMode="numeric"
            min={1}
            max={MAX_CARD_NUMBER}
            step={1}
            required
            value={quantity}
            onChange={(event) => setQuantity(event.target.value)}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 dark:border-tournament-dark-border dark:bg-tournament-dark-muted dark:text-slate-100 sm:w-40"
          />
          <button
            type="submit"
            disabled={isLoading}
            className="inline-flex items-center justify-center rounded-lg bg-purple-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-purple-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isLoading ? "Buscando..." : "Buscar números"}
          </button>
        </div>
        {error && (
          <p role="alert" className="text-sm text-red-600 dark:text-red-300">
            {error}
          </p>
        )}
      </form>

      {numbers.length > 0 && (
        <article className="space-y-4 rounded-2xl border border-tournament-dark-accent bg-white p-6 shadow-sm dark:border-tournament-dark-border dark:bg-tournament-dark-surface">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div aria-live="polite">
              <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
                {ranges.length === 1
                  ? formatRange(ranges[0])
                  : `${ranges.length} rangos combinados`}
              </h2>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                {numbers.length === 1
                  ? "1 número libre"
                  : ranges.length === 1
                    ? `${numbers.length} números consecutivos libres`
                    : `${numbers.length} números libres: ${ranges.map(formatRange).join(", ")}`}
              </p>
            </div>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex w-fit items-center gap-2 rounded-lg border border-tournament-dark-accent px-4 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-100 dark:border-tournament-dark-border dark:text-slate-200 dark:hover:bg-tournament-dark-muted"
            >
              <IoCopyOutline className="h-4 w-4" aria-hidden="true" />
              Copiar números
            </button>
          </div>

          <div className="max-h-96 space-y-5 overflow-auto">
            {ranges.map((range) => (
              <div key={range[0]} className="space-y-2">
                {ranges.length > 1 && (
                  <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                    {formatRange(range)}{" "}
                    <span className="font-normal text-slate-500 dark:text-slate-400">
                      ({range.length} {range.length === 1 ? "número" : "números"})
                    </span>
                  </h3>
                )}
                <ul className="grid grid-cols-[repeat(auto-fill,minmax(4rem,1fr))] gap-2">
                  {range.map((number) => (
                    <li
                      key={number}
                      className="rounded-lg border border-slate-200 py-1.5 text-center font-mono text-sm text-slate-700 dark:border-tournament-dark-border dark:text-slate-200"
                    >
                      {number}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          <p className="text-xs text-slate-500 dark:text-slate-400">
            Si los pegas en Excel, dale antes formato de texto a la columna para
            conservar los ceros iniciales.
          </p>
        </article>
      )}
    </section>
  );
};
