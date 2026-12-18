"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { MdTimer } from "react-icons/md";
import { IoArrowForward } from "react-icons/io5";
import { SixButton } from "@/components/ui/six/SixButton";
import { SixTag } from "@/components/ui/six/SixTag";

type HeroTournament = {
  id: string;
  title: string;
  date: string;
  status: "pending" | "in_progress";
} | null;

const formatCountdown = (diffMs: number) => {
  if (diffMs <= 0 || Number.isNaN(diffMs)) return "En curso";
  const totalMinutes = Math.floor(diffMs / 60000);
  const days = Math.floor(totalMinutes / 1440);
  const hours = Math.floor((totalMinutes % 1440) / 60);
  const minutes = totalMinutes % 60;

  return `${String(days).padStart(2, "0")}d ${String(hours).padStart(
    2,
    "0",
  )}h ${String(minutes).padStart(2, "0")}m`;
};

type Props = {
  tournament: HeroTournament;
};

export function PublicTournamentsHero({ tournament }: Props) {
  const [countdown, setCountdown] = useState("Calculando...");

  useEffect(() => {
    if (!tournament?.date) {
      setCountdown("Por confirmar");
      return;
    }

    const targetDate = new Date(tournament.date);

    const updateCountdown = () => {
      // Calcula el contador en cliente para evitar desfases en SSR.
      const diffMs = targetDate.getTime() - Date.now();
      setCountdown(formatCountdown(diffMs));
    };

    updateCountdown();
    const intervalId = setInterval(updateCountdown, 60000);

    return () => clearInterval(intervalId);
  }, [tournament?.date]);

  const formatDateTime = (value: string) => {
    const date = new Date(value);
    const day = date.toLocaleDateString("es-CO", { day: "2-digit" });
    const rawMonth = date.toLocaleDateString("es-CO", { month: "short" });
    const month = rawMonth.replace(".", "");
    const monthLabel = month
      ? `${month.charAt(0).toUpperCase()}${month.slice(1)}`
      : month;
    const year = date.getFullYear();
    const formattedTime = date.toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
    });

    return `${day} ${monthLabel}, ${year} ${formattedTime}`;
  };

  return (
    <section className="relative isolate overflow-hidden rounded-[2rem] bg-six-pulse font-display text-white shadow-six-pop">
      <div className="absolute inset-0 -z-10 bg-[url('/tournaments/SMCC-baner.jpg')] bg-cover bg-top opacity-35 mix-blend-luminosity" />
      <div className="absolute inset-0 -z-10 bg-gradient-to-r from-six-night/70 via-six-night/30 to-transparent" />
      <Image
        src="/global/RuedaSouls.svg"
        alt=""
        aria-hidden="true"
        width={520}
        height={520}
        className="pointer-events-none absolute -right-20 top-1/2 -z-10 hidden w-[420px] -translate-y-1/2 opacity-30 motion-safe:animate-six-turn md:block"
      />

      <div className="flex flex-col items-start gap-5 px-6 py-10 md:w-2/3 md:px-12 md:py-14">
        <SixTag>
          {tournament?.status === "in_progress" ? "En curso" : "Próximo torneo"}
        </SixTag>
        <h2 className="text-4xl font-extrabold leading-[0.95] tracking-[-0.05em] md:text-6xl">
          {tournament?.title ?? "Torneo nacional"}
        </h2>

        <div className="flex items-center gap-3 rounded-2xl bg-white/15 px-4 py-3 backdrop-blur">
          <MdTimer aria-hidden="true" className="text-2xl text-six-yel md:text-3xl" />
          <div className="flex flex-col">
            {tournament?.date && (
              <span className="font-label text-xs text-white/80">
                {formatDateTime(tournament.date)}
              </span>
            )}
            <span className="text-lg font-extrabold tracking-[-0.03em] md:text-xl">
              Inicia en: {countdown}
            </span>
          </div>
        </div>

        <SixButton
          href={tournament?.id ? `/torneos/${tournament.id}` : "/torneos"}
          title={
            tournament?.title
              ? `Ver torneo ${tournament.title}`
              : "Ver torneos"
          }
          icon={<IoArrowForward />}
        >
          Ver torneo
        </SixButton>
      </div>
    </section>
  );
}
