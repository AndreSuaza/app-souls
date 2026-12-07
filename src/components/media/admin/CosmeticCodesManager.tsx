"use client";

import { MediaTabPanel } from "./MediaTabPanel";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import {
  IoCopyOutline,
  IoDownloadOutline,
  IoKeyOutline,
  IoRefreshOutline,
  IoTrashOutline,
} from "react-icons/io5";
import {
  generateCosmeticCodesAction,
  getAdminCosmeticCodeOptionsAction,
  getAdminCosmeticCodesAction,
  readAdminCosmeticCodesAction,
  revokeCosmeticCodeAction,
} from "@/actions/profile/cosmetic-codes.action";
import { useToastStore } from "@/store";

type CosmeticOption = Awaited<ReturnType<typeof getAdminCosmeticCodeOptionsAction>>[number];
type CodeList = Awaited<ReturnType<typeof getAdminCosmeticCodesAction>>;

const statusLabel: Record<string, string> = {
  ACTIVE: "Activo",
  REDEEMED: "Canjeado",
  REVOKED: "Revocado",
  EXPIRED: "Expirado",
};

export const CosmeticCodesManager = ({ initialId = "" }: { initialId?: string }) => {
  const showToast = useToastStore((state) => state.showToast);
  const [options, setOptions] = useState<CosmeticOption[]>([]);
  const [codes, setCodes] = useState<CodeList | null>(null);
  const [avatarId, setAvatarId] = useState(initialId);
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [campaign, setCampaign] = useState("");
  const [expiresAt, setExpiresAt] = useState("");
  const [status, setStatus] = useState("ALL");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [generatedCodes, setGeneratedCodes] = useState<string[]>([]);
  const [generatedBatch, setGeneratedBatch] = useState<string | null>(null);

  const loadCodes = async (nextPage = page) => {
    setLoading(true);
    try {
      setCodes(await getAdminCosmeticCodesAction({ page: nextPage, status }));
    } catch (error) {
      showToast(error instanceof Error ? error.message : "No se pudieron cargar los códigos", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    Promise.all([getAdminCosmeticCodeOptionsAction(), getAdminCosmeticCodesAction({ page: 1, status: "ALL" })])
      .then(([nextOptions, nextCodes]) => {
        setOptions(nextOptions);
        setCodes(nextCodes);
      })
      .catch((error) => showToast(error instanceof Error ? error.message : "No se pudo cargar el módulo", "error"))
      .finally(() => setLoading(false));
  }, [showToast]);

  useEffect(() => {
    setPage(1);
    void loadCodes(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status]);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => setDebouncedQuery(query), 300);
    return () => window.clearTimeout(timeoutId);
  }, [query]);

  const selected = useMemo(() => options.find((option) => option.id === avatarId), [avatarId, options]);
  const normalize = (value: string) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
  const term = normalize(debouncedQuery);
  const matches = options.filter((option) => normalize(`${option.name} ${option.type}`).includes(term));

  const downloadCsv = (batch: string, rows: { code: string; status: string }[]) => {
    const csv = ["codigo,estado", ...rows.map(({ code, status }) => `${code},${statusLabel[status]}`)].join("\r\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `codigos-${batch}.csv`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
  };

  const copyCodes = async (getText: () => Promise<string>, multiple = false) => {
    try {
      // Safari requiere iniciar la escritura durante el clic, antes de la consulta al servidor.
      if (typeof ClipboardItem !== "undefined" && navigator.clipboard?.write) {
        const content = getText().then((text) => new Blob([text], { type: "text/plain" }));
        await navigator.clipboard.write([new ClipboardItem({ "text/plain": content })]);
      } else {
        await navigator.clipboard.writeText(await getText());
      }
      showToast(multiple ? "Códigos copiados" : "Código copiado", "success");
    } catch (error) {
      showToast(error instanceof Error ? error.message : "No se pudo copiar el código.", "error");
    }
  };

  const exportBatch = async (batchId: string) => {
    try {
      downloadCsv(batchId, await readAdminCosmeticCodesAction({ batchId }));
    } catch (error) {
      showToast(error instanceof Error ? error.message : "No se pudo exportar el lote.", "error");
    }
  };

  const generate = async () => {
    if (!avatarId) {
      showToast("Selecciona un cosmético.", "error");
      return;
    }
    setGenerating(true);
    try {
      const result = await generateCosmeticCodesAction({
        avatarId,
        quantity: Number(quantity),
        campaign: campaign || null,
        expiresAt: expiresAt || null,
      });
      setGeneratedCodes(result.codes.map((item) => item.code));
      setGeneratedBatch(result.batchId);
      showToast(result.codes.length === 1 ? "Código generado" : `${result.codes.length} códigos generados`, "success");
      await loadCodes(1);
      setPage(1);
    } catch (error) {
      showToast(error instanceof Error ? error.message : "No se pudieron generar los códigos", "error");
    } finally {
      setGenerating(false);
    }
  };

  const revoke = async (id: string) => {
    try {
      await revokeCosmeticCodeAction({ id });
      showToast("Código revocado", "success");
      await loadCodes(page);
    } catch (error) {
      showToast(error instanceof Error ? error.message : "No se pudo revocar el código", "error");
    }
  };

  return (
    <MediaTabPanel>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
            <IoKeyOutline className="text-purple-500" /> Códigos de canje
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Cada código desbloquea un cosmético una sola vez.
          </p>
        </div>
        <button type="button" onClick={() => void loadCodes(page)} title="Actualizar códigos" className="inline-flex items-center gap-2 rounded-lg border border-tournament-dark-border px-3 py-2 text-xs font-semibold dark:text-slate-200">
          <IoRefreshOutline /> Actualizar
        </button>
      </div>

      <div className="grid gap-3 rounded-xl border border-tournament-dark-border bg-white p-4 dark:bg-tournament-dark-surface sm:grid-cols-2 lg:grid-cols-5">
        <div className="flex flex-col gap-1 text-sm lg:col-span-2">
          <label htmlFor="cosmetic-search" className="block text-xs font-semibold">Cosmético</label>
          <input id="cosmetic-search" type="search" value={query} placeholder="Buscar por nombre o tipo"
            onChange={(event) => { setQuery(event.target.value); setAvatarId(""); }}
            className="w-full rounded-lg border border-tournament-dark-border bg-white px-3 py-2 dark:bg-tournament-dark-muted" />
          {selected ? (
            <div className="flex items-center gap-3">
              <Image src={selected.imageUrl} alt={selected.name} width={112} height={80} className="h-20 w-28 object-contain" />
              <span>{selected.name} · {selected.type}</span>
              <button type="button" className="text-xs underline" onClick={() => { setAvatarId(""); setQuery(""); document.getElementById("cosmetic-search")?.focus(); }}>Cambiar</button>
            </div>
          ) : (
            <div className="max-h-36 overflow-y-auto rounded-lg border border-tournament-dark-border">
              {matches.map((option) => (
                <button type="button" key={option.id} onClick={() => { setAvatarId(option.id); setQuery(""); }}
                  className="block w-full px-3 py-2 text-left hover:bg-purple-500/10 focus-visible:bg-purple-500/10">
                  {option.name} · {option.type}
                </button>
              ))}
              {!matches.length && <p className="px-3 py-2 text-xs">{loading ? "Cargando…" : "Sin resultados"}</p>}
            </div>
          )}
        </div>
        <label className="flex flex-col gap-1 text-xs font-semibold text-slate-600 dark:text-slate-300">
          <span>Cantidad</span>
          <input type="number" min={1} max={500} value={quantity} onChange={(event) => setQuantity(event.target.value)} className="w-full rounded-lg border border-tournament-dark-border bg-white px-3 py-2 text-sm dark:bg-tournament-dark-muted" />
        </label>
        <label className="flex flex-col gap-1 text-xs font-semibold text-slate-600 dark:text-slate-300">
          <span>Vencimiento</span>
          <input type="datetime-local" value={expiresAt} onChange={(event) => setExpiresAt(event.target.value)} className="w-full rounded-lg border border-tournament-dark-border bg-white px-3 py-2 text-sm dark:bg-tournament-dark-muted" />
        </label>
        <label className="flex flex-col gap-1 text-xs font-semibold text-slate-600 dark:text-slate-300">
          <span>Campaña</span>
          <input value={campaign} onChange={(event) => setCampaign(event.target.value)} placeholder="Opcional" className="w-full rounded-lg border border-tournament-dark-border bg-white px-3 py-2 text-sm dark:bg-tournament-dark-muted" />
        </label>
        <button type="button" onClick={() => void generate()} disabled={generating || !selected} className="inline-flex items-center justify-center gap-2 rounded-lg bg-purple-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50 sm:col-span-2 lg:col-span-5">
          <IoKeyOutline /> {generating ? "Generando…" : "Generar códigos"}
        </button>
      </div>

      {generatedBatch && generatedCodes.length > 0 && (
        <div className="rounded-xl border border-emerald-300/60 bg-emerald-50 p-4 dark:border-emerald-400/30 dark:bg-emerald-500/10">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-semibold text-emerald-800 dark:text-emerald-100">Lote generado ({generatedCodes.length})</p>
            <div className="flex gap-2">
              <button type="button" onClick={() => void copyCodes(async () => generatedCodes.join("\n"), true)} title="Copiar todos los códigos" className="inline-flex items-center gap-1 rounded-lg border border-emerald-400 px-3 py-2 text-xs font-semibold text-emerald-800 dark:text-emerald-100"><IoCopyOutline /> Copiar todos</button>
              <button type="button" onClick={() => void exportBatch(generatedBatch)} title="Descargar lote en CSV" className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white"><IoDownloadOutline /> Exportar CSV</button>
            </div>
          </div>
          <ul className="mt-3 max-h-48 divide-y divide-emerald-200 overflow-auto rounded-lg bg-white/80 px-3 text-xs text-slate-700 dark:divide-emerald-800 dark:bg-black/20 dark:text-emerald-50">
            {generatedCodes.map((code, index) => (
              <li key={code} className="flex items-center justify-between gap-2 py-1">
                <code>{code}</code>
                <button type="button" title="Copiar código" aria-label={`Copiar código ${index + 1}`} onClick={() => void copyCodes(async () => code)} className="rounded-lg p-2 hover:bg-emerald-100 dark:hover:bg-emerald-900"><IoCopyOutline /></button>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="flex items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Códigos recientes</h3>
          {codes?.items.some((item) => !item.canRecover) && (
            <p id="legacy-code-export" className="mt-1 text-xs text-slate-600 dark:text-slate-300">
              Para los lotes anteriores necesitas la copia original. Puedes exportar los lotes nuevos desde Acciones.
            </p>
          )}
        </div>
        <select value={status} onChange={(event) => setStatus(event.target.value)} className="rounded-lg border border-tournament-dark-border bg-white px-3 py-2 text-xs dark:bg-tournament-dark-muted">
          <option value="ALL">Todos</option><option value="ACTIVE">Activos</option><option value="REDEEMED">Canjeados</option><option value="REVOKED">Revocados</option><option value="EXPIRED">Expirados</option>
        </select>
      </div>
      <div className="overflow-x-auto rounded-xl border border-tournament-dark-border">
        <table className="w-full min-w-[700px] text-left text-xs">
          <thead className="bg-slate-100 text-slate-500 dark:bg-tournament-dark-muted dark:text-slate-300"><tr><th className="px-3 py-2">Código</th><th className="px-3 py-2">Cosmético</th><th className="px-3 py-2">Campaña</th><th className="px-3 py-2">Estado</th><th className="px-3 py-2">Vencimiento</th><th className="px-3 py-2 text-right">Acciones</th></tr></thead>
          <tbody className="divide-y divide-slate-200 dark:divide-tournament-dark-border">
            {loading ? <tr><td colSpan={6} className="px-3 py-8 text-center text-slate-500">Cargando…</td></tr> : codes?.items.map((item) => (
              <tr key={item.id}>
                <td className="px-3 py-2 font-mono text-slate-700 dark:text-slate-200">{item.codePreview}</td>
                <td className="px-3 py-2">
                  <span className="inline-flex items-center gap-2"><Image src={item.avatar.imageUrl} alt="" width={28} height={38} className="rounded object-cover" />{item.avatar.name}</span>
                </td>
                <td className="px-3 py-2 text-slate-500">{item.campaign || "—"}</td>
                <td className="px-3 py-2 font-semibold">{statusLabel[item.status] ?? item.status}</td>
                <td className="px-3 py-2 text-slate-500">{item.expiresAt ? new Date(item.expiresAt).toLocaleString("es-CO") : "Sin vencimiento"}</td>
                <td className="px-3 py-2">
                  <div className="flex items-center justify-end gap-1">
                    {item.canRecover ? (
                        <button type="button" title="Copiar código completo" aria-label={`Copiar ${item.codePreview}`}
                          onClick={() => void copyCodes(async () => (await readAdminCosmeticCodesAction({ id: item.id }))[0].code)}
                          className="rounded-lg p-2 hover:bg-purple-100 dark:hover:bg-purple-500/20"><IoCopyOutline /></button>
                    ) : <span title="El código completo solo está disponible en la copia original del lote." className="text-slate-500">Lote anterior</span>}
                    <button
                      type="button"
                      disabled={!item.canRecover}
                      title="Exportar el lote completo en CSV"
                      aria-label={`Exportar CSV del lote de ${item.codePreview}`}
                      aria-describedby={item.canRecover ? undefined : "legacy-code-export"}
                      onClick={() => void exportBatch(item.batchId)}
                      className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg border border-slate-300 px-2 py-1.5 font-semibold enabled:hover:bg-purple-100 disabled:opacity-50 dark:border-tournament-dark-border dark:enabled:hover:bg-purple-500/20"
                    >
                      <IoDownloadOutline /> Exportar CSV
                    </button>
                    {item.status === "ACTIVE" && <button type="button" onClick={() => void revoke(item.id)} title="Revocar código" className="rounded-lg p-2 text-red-600 hover:bg-red-50 dark:text-red-300 dark:hover:bg-red-500/10"><IoTrashOutline /></button>}
                  </div>
                </td>
              </tr>
            ))}
            {!loading && codes?.items.length === 0 && <tr><td colSpan={6} className="px-3 py-8 text-center text-slate-500">No hay códigos.</td></tr>}
          </tbody>
        </table>
      </div>
      {codes && codes.total > 25 && <div className="flex items-center justify-end gap-2"><button type="button" disabled={page <= 1} onClick={() => { const next = page - 1; setPage(next); void loadCodes(next); }} className="rounded-lg border border-tournament-dark-border px-3 py-1 text-xs disabled:opacity-40">Anterior</button><span className="text-xs text-slate-500">Página {page} de {Math.ceil(codes.total / 25)}</span><button type="button" disabled={page >= Math.ceil(codes.total / 25)} onClick={() => { const next = page + 1; setPage(next); void loadCodes(next); }} className="rounded-lg border border-tournament-dark-border px-3 py-1 text-xs disabled:opacity-40">Siguiente</button></div>}
    </MediaTabPanel>
  );
};

