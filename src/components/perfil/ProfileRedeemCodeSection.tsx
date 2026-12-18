"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import Image from "next/image";
import { IoCheckmarkCircleOutline } from "react-icons/io5";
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
    <section className="space-y-5 rounded-[2rem] bg-six-surface p-5 shadow-six-soft sm:p-6">
      <form onSubmit={submit} className="flex flex-col gap-3 sm:flex-row">
        <input value={code} onChange={(event) => setCode(event.target.value.toUpperCase())} placeholder="SIX-XXXX-XXXX-XXXX" autoComplete="off" className="min-w-0 flex-1 rounded-full border border-six-ink/10 bg-six-paper px-5 py-3 font-mono text-sm tracking-wider text-six-ink outline-none focus:border-six-vio" />
        <button type="submit" disabled={isSubmitting || !code.trim()} className="rounded-full bg-six-yel px-5 py-3 text-sm font-semibold text-six-night transition hover:brightness-105 disabled:opacity-50">{isSubmitting ? "Validando…" : "Canjear"}</button>
      </form>
      {result && <div className="flex items-center gap-4 rounded-xl border border-emerald-300/60 bg-emerald-50 p-4 dark:border-emerald-400/30 dark:bg-emerald-500/10"><Image src={result.avatar.imageUrl} alt={result.avatar.name} width={64} height={88} className="rounded-2xl object-cover" /><div><p className="flex items-center gap-1 text-sm font-semibold text-emerald-800 dark:text-emerald-100"><IoCheckmarkCircleOutline /> {result.avatar.name}</p><p className="mt-1 text-xs text-emerald-700 dark:text-emerald-200/80">El cosmético ya está disponible en tu colección.</p></div></div>}
    </section>
  );
};

