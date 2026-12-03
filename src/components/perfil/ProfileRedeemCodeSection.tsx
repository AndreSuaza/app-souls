"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import Image from "next/image";
import { IoCheckmarkCircleOutline, IoKeyOutline } from "react-icons/io5";
import { redeemCosmeticCodeAction } from "@/actions";
import { useToastStore } from "@/store";

export const ProfileRedeemCodeSection = () => {
  const showToast = useToastStore((state) => state.showToast);
  const [code, setCode] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [result, setResult] = useState<Awaited<ReturnType<typeof redeemCosmeticCodeAction>> | null>(null);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!code.trim()) return;
    setIsSubmitting(true);
    try {
      const nextResult = await redeemCosmeticCodeAction({
        code,
        requestId: crypto.randomUUID(),
      });
      setResult(nextResult);
      setCode("");
      showToast(`Cosmético desbloqueado: ${nextResult.avatar.name}`, "success");
    } catch (error) {
      showToast(error instanceof Error ? error.message : "No se pudo canjear el código", "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-tournament-dark-border dark:bg-tournament-dark-surface/80">
      <div className="flex items-start gap-3">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-purple-200 bg-purple-100 text-purple-700 dark:border-purple-500/40 dark:bg-purple-500/15 dark:text-purple-200"><IoKeyOutline className="h-5 w-5" /></span>
        <div><h2 className="text-lg font-semibold text-slate-900 dark:text-white">Canjear código</h2><p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Ingresa un código promocional para desbloquear un cosmético en tu colección.</p></div>
      </div>
      <form onSubmit={submit} className="flex flex-col gap-3 sm:flex-row">
        <input value={code} onChange={(event) => setCode(event.target.value.toUpperCase())} placeholder="SIX-XXXX-XXXX-XXXX" autoComplete="off" className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 font-mono text-sm tracking-wider text-slate-800 outline-none focus:border-purple-400 dark:border-tournament-dark-border dark:bg-tournament-dark-muted dark:text-white" />
        <button type="submit" disabled={isSubmitting || !code.trim()} className="rounded-xl bg-purple-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-purple-500 disabled:opacity-50">{isSubmitting ? "Validando…" : "Canjear"}</button>
      </form>
      {result && <div className="flex items-center gap-4 rounded-xl border border-emerald-300/60 bg-emerald-50 p-4 dark:border-emerald-400/30 dark:bg-emerald-500/10"><Image src={result.avatar.imageUrl} alt={result.avatar.name} width={64} height={88} className="rounded-lg object-cover" /><div><p className="flex items-center gap-1 text-sm font-semibold text-emerald-800 dark:text-emerald-100"><IoCheckmarkCircleOutline /> {result.avatar.name}</p><p className="mt-1 text-xs text-emerald-700 dark:text-emerald-200/80">El cosmético ya está disponible en tu colección.</p></div></div>}
    </section>
  );
};

