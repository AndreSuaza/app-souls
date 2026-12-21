"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  FiAward,
  FiBarChart2,
  FiChevronRight,
  FiMapPin,
  FiPlayCircle,
  FiSearch,
  FiTarget,
  FiZap,
} from "react-icons/fi";
import type { PublicPlayerRankingItem } from "@/interfaces";
import { SixPageHeader } from "@/components/ui/six/SixPageHeader";
import { getAvatarUrl } from "@/utils/avatar-image";

// Estadísticas de la tarjeta del campeón, cada una con su icono y color.
const championStats = (player: PublicPlayerRankingItem) => [
  {
    label: "Victorias",
    value: player.eloPoints,
    icon: <FiZap />,
    tone: "bg-six-yel text-six-night",
  },
  {
    label: "Partidas",
    value: player.matchesPlayed,
    icon: <FiPlayCircle />,
    tone: "bg-six-vio text-white",
  },
  {
    label: "Torneos",
    value: player.tournamentsPlayed,
    icon: <FiAward />,
    tone: "bg-six-pink text-white",
  },
  {
    label: "Rendimiento",
    value: `${player.winrate}%`,
    icon: <FiBarChart2 />,
    tone: "bg-six-grn text-six-night",
  },
];

type Props = {
  players: PublicPlayerRankingItem[];
};

const rankTone = (rank: number) => {
  if (rank === 1) {
    return {
      border: "border-amber-400/70",
      text: "text-amber-600 dark:text-amber-300",
      accent: "bg-amber-400",
      badge:
        "border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-400/40 dark:bg-amber-400/10 dark:text-amber-200",
    };
  }

  if (rank === 2) {
    return {
      border: "border-six-ink/25",
      text: "text-six-mut",
      accent: "bg-six-ink/60",
      badge:
        "border-six-ink/10 bg-six-paper text-six-ink",
    };
  }

  if (rank === 3) {
    return {
      border: "border-orange-500/60",
      text: "text-orange-700 dark:text-orange-300",
      accent: "bg-orange-500",
      badge:
        "border-orange-300 bg-orange-50 text-orange-800 dark:border-orange-400/40 dark:bg-orange-400/10 dark:text-orange-200",
    };
  }

  return {
    border: "border-six-vio/40",
    text: "text-six-mag",
    accent: "bg-teal-400",
    badge:
      "border-six-vio/40 bg-six-vio/10 text-six-mag",
  };
};

const getFullName = (player: PublicPlayerRankingItem) =>
  [player.name, player.lastname].filter(Boolean).join(" ") || "Jugador Souls";

const getLocation = (player: PublicPlayerRankingItem) =>
  [player.city, player.storeName].filter(Boolean).join(" · ") ||
  "Circuito Souls";

const PlayerAvatar = ({
  player,
  className,
  sizes,
}: {
  player: PublicPlayerRankingItem;
  className: string;
  sizes: string;
}) => (
  <Image
    src={getAvatarUrl(player.image)}
    alt={`Avatar de ${player.nickname}`}
    title={player.nickname}
    fill
    sizes={sizes}
    className={className}
  />
);

export const PublicPlayerRanking = ({ players }: Props) => {
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const elitePlayers = players.slice(0, 9);
  const champion = elitePlayers[0] ?? null;
  const contenders = elitePlayers.slice(1);
  const rankedPlayers = players.slice(9);

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      setDebouncedSearch(search);
    }, 300);

    return () => clearTimeout(timeoutId);
  }, [search]);

  const filteredPlayers = useMemo(() => {
    const normalized = debouncedSearch.trim().toLocaleLowerCase("es");
    if (!normalized) return rankedPlayers;

    return rankedPlayers.filter((player) =>
      [player.nickname, player.name, player.lastname]
        .filter(Boolean)
        .some((value) => value?.toLocaleLowerCase("es").includes(normalized)),
    );
  }, [debouncedSearch, rankedPlayers]);

  return (
    <div className="min-h-screen overflow-x-clip bg-six-paper font-display text-six-ink">
      <SixPageHeader
        title="Jugadores"
        tag="Clasificación de Almas"
      />

      <main className="mx-auto w-full max-w-7xl px-4 pb-16 pt-10 sm:px-6 lg:px-8">
        <div className="mb-8 flex items-end justify-between gap-6">
          <div>
            <p className="text-xs font-label text-amber-600 dark:text-amber-300">
              Élite del circuito
            </p>
            <h2 className="mt-3 font-display font-extrabold text-5xl tracking-[-0.04em] text-six-ink">
              Top 9 jugadores
            </h2>
          </div>
          <p className="hidden max-w-md text-right text-sm text-six-mut md:block">
            Los nueve jugadores con mayor puntuación competitiva vigente.
          </p>
        </div>

        {champion ? (
          <section className="space-y-4">
            <article
              className={`group relative overflow-hidden rounded-2xl border bg-six-surface shadow-xl transition duration-300 hover:-translate-y-1 ${rankTone(1).border}`}
            >
              <div
                className={`absolute inset-y-0 left-0 w-1 ${rankTone(1).accent}`}
              />
              <div className="grid md:grid-cols-[290px_minmax(0,1fr)]">
                <div className="relative min-h-[300px] overflow-hidden bg-six-ink/10 md:min-h-[350px]">
                  <PlayerAvatar
                    player={champion}
                    sizes="(max-width: 768px) 100vw, 290px"
                    className="object-cover transition duration-700 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
                  <span className="absolute bottom-4 left-5 font-display font-extrabold text-8xl leading-none text-amber-300">
                    01
                  </span>
                </div>

                <div className="flex min-w-0 flex-col justify-between p-6 sm:p-8">
                  <div>
                    <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
                      <div className="min-w-0">
                        <span
                          className={`inline-flex rounded-2xl border px-3 py-1 text-[11px] font-label ${rankTone(1).badge}`}
                        >
                          Campeón del ranking
                        </span>
                        <h3 className="mt-4 break-words font-display font-extrabold text-5xl leading-none tracking-[-0.04em] text-six-ink sm:text-6xl">
                          {champion.nickname}
                        </h3>
                        <p className="mt-2 text-sm text-six-mut">
                          {getFullName(champion)}
                        </p>
                        <p className="mt-3 flex items-center gap-2 text-sm text-six-mut">
                          <FiMapPin className="h-4 w-4 text-teal-500" />
                          {getLocation(champion)}
                        </p>
                      </div>

                      <div className="border-l-2 border-amber-400 pl-4 sm:text-right">
                        <p className="font-display font-extrabold text-5xl text-six-mag">
                          {champion.eloPoints}
                        </p>
                        <p className="text-[11px] font-label text-six-mut">
                          Puntos ELO
                        </p>
                      </div>
                    </div>

                    <div className="mt-8 grid grid-cols-2 gap-3 lg:grid-cols-4">
                      {championStats(champion).map((stat) => (
                        <div
                          key={stat.label}
                          className="flex items-center gap-2 rounded-2xl bg-six-paper p-2.5 sm:gap-3 sm:p-4"
                        >
                          <span
                            aria-hidden="true"
                            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-base sm:h-10 sm:w-10 sm:rounded-xl sm:text-lg ${stat.tone}`}
                          >
                            {stat.icon}
                          </span>
                          <span className="min-w-0">
                            <span className="block font-display text-2xl font-extrabold leading-none tracking-[-0.04em] text-six-ink sm:text-3xl">
                              {stat.value}
                            </span>
                            <span className="mt-1 block text-[10px] font-label text-six-mut sm:text-[11px]">
                              {stat.label}
                            </span>
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <Link
                    href={`/perfil/${encodeURIComponent(champion.nickname)}`}
                    className="mt-8 inline-flex w-fit items-center gap-2 rounded-full bg-six-yel px-5 py-3 text-sm font-bold tracking-tight text-six-night shadow-six-btn transition hover:-translate-y-0.5"
                  >
                    Ver perfil
                    <FiChevronRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>
            </article>

            <div className="grid gap-4 md:grid-cols-2">
              {contenders.map((player) => {
                const tone = rankTone(player.rank);
                return (
                  <Link
                    key={player.id}
                    href={`/perfil/${encodeURIComponent(player.nickname)}`}
                    className={`group relative grid min-h-[150px] grid-cols-[118px_minmax(0,1fr)] overflow-hidden rounded-2xl border bg-six-surface shadow-six-soft transition duration-300 hover:-translate-y-1 hover:shadow-xl ${tone.border}`}
                  >
                    <div className="relative min-h-[150px] overflow-hidden bg-six-ink/10">
                      <PlayerAvatar
                        player={player}
                        sizes="118px"
                        className="object-cover transition duration-500 group-hover:scale-105"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/65 to-transparent" />
                      <span
                        className="absolute left-2 top-2 -rotate-3 rounded-lg bg-six-yel px-2 py-0.5 text-xl font-extrabold tracking-[-0.04em] text-six-night shadow-six-soft"
                      >
                        {String(player.rank).padStart(2, "0")}
                      </span>
                    </div>

                    <div className="flex min-w-0 flex-col justify-center p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <h3 className="break-words font-display font-extrabold text-2xl tracking-[-0.04em] text-six-ink">
                            {player.nickname}
                          </h3>
                          <p className="mt-1 truncate text-xs text-six-mut">
                            {getFullName(player)}
                          </p>
                        </div>
                        <div className="shrink-0 text-right">
                          <p className="text-lg font-bold text-six-mag">
                            {player.eloPoints}
                          </p>
                          <p className="text-[11px] font-label text-six-mut">
                            ELO
                          </p>
                        </div>
                      </div>
                      <div className="mt-4 flex items-center justify-between gap-3">
                        <p className="min-w-0 truncate text-xs text-six-mut">
                          {getLocation(player)}
                        </p>
                        <span className="shrink-0 text-xs font-bold text-teal-700 dark:text-teal-300">
                          {player.winrate}%
                        </span>
                      </div>
                      <div className="mt-2 h-1 overflow-hidden bg-six-ink/10">
                        <div
                          className="h-full bg-teal-400"
                          style={{ width: `${player.winrate}%` }}
                        />
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>
        ) : (
          <div className="rounded-2xl border border-dashed border-six-ink/10 bg-six-surface p-10 text-center text-six-mut">
            Aún no hay jugadores disponibles para construir el ranking.
          </div>
        )}

        <section className="mt-20">
          <div className="flex flex-col gap-6 border-b border-six-ink/10 pb-6 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="text-xs font-label text-teal-700 dark:text-teal-300">
                Clasificación oficial
              </p>
              <h2 className="mt-3 font-display font-extrabold text-4xl tracking-[-0.04em] text-six-ink sm:text-5xl">
                Posiciones 10 al 100
              </h2>
            </div>

            <label className="relative block w-full md:max-w-sm">
              <span className="sr-only">Buscar jugador</span>
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Buscar jugador"
                className="h-11 w-full border-0 border-b border-six-ink/10 bg-transparent pl-0 pr-10 text-sm text-six-ink outline-none transition placeholder:text-six-mut focus:border-six-vio focus:ring-0"
              />
              <FiSearch className="pointer-events-none absolute right-2 top-1/2 h-5 w-5 -translate-y-1/2 text-six-mut" />
            </label>
          </div>

          <div className="mt-6 max-h-[720px] overflow-y-auto rounded-2xl border border-six-ink/10 bg-six-surface shadow-six-soft">
            <div className="sticky top-0 z-10 hidden grid-cols-[80px_minmax(0,1fr)_160px_112px_48px] border-b border-six-ink/10 bg-six-paper text-xs font-label text-six-mut md:grid lg:grid-cols-[80px_minmax(0,1fr)_240px_180px_112px_48px]">
              <span className="p-4">Pos.</span>
              <span className="p-4">Jugador</span>
              <span className="hidden p-4 lg:block">Circuito</span>
              <span className="p-4">Rendimiento</span>
              <span className="p-4 text-right">ELO</span>
              <span className="sr-only">Perfil</span>
            </div>

            <div className="divide-y divide-six-ink/10">
              {filteredPlayers.map((player) => (
                <Link
                  key={player.id}
                  href={`/perfil/${encodeURIComponent(player.nickname)}`}
                  title={`Ver perfil de ${player.nickname}`}
                  className="group grid grid-cols-[48px_minmax(0,1fr)_auto] items-center gap-3 p-3 transition hover:bg-six-vio/10 active:bg-six-vio/10 md:grid-cols-[80px_minmax(0,1fr)_160px_112px_48px] md:gap-0 md:p-0 lg:grid-cols-[80px_minmax(0,1fr)_240px_180px_112px_48px]"
                >
                  <span className="font-display font-extrabold text-2xl text-six-mut md:p-4">
                    {String(player.rank).padStart(2, "0")}
                  </span>

                  <span className="flex min-w-0 items-center gap-3 md:p-4">
                    <span className="relative h-9 w-9 shrink-0 overflow-hidden rounded-full border border-six-ink/10 md:h-10 md:w-10">
                      <PlayerAvatar
                        player={player}
                        sizes="40px"
                        className="object-cover"
                      />
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate font-semibold text-six-ink">
                        {player.nickname}
                      </span>
                      <span className="block truncate text-xs text-six-mut">
                        <span className="md:hidden">{getLocation(player)}</span>
                        <span className="hidden md:inline">
                          {getFullName(player)}
                        </span>
                      </span>
                    </span>
                  </span>

                  <span className="hidden p-4 text-sm text-six-mut lg:block">
                    {getLocation(player)}
                  </span>

                  <span className="hidden items-center gap-3 p-4 md:flex">
                    <span className="h-1.5 flex-1 overflow-hidden bg-six-ink/10">
                      <span
                        className="block h-full bg-teal-400"
                        style={{ width: `${player.winrate}%` }}
                      />
                    </span>
                    <span className="w-10 text-right text-xs font-bold text-teal-700 dark:text-teal-300">
                      {player.winrate}%
                    </span>
                  </span>

                  <span className="text-right">
                    <span className="block font-bold text-six-mag md:p-4">
                      {player.eloPoints}
                    </span>
                    <span className="block text-[11px] font-label text-six-mut md:hidden">
                      ELO
                    </span>
                  </span>

                  <span className="hidden h-full items-center justify-center text-six-mut transition group-hover:text-six-mag md:flex">
                    <FiChevronRight className="h-4 w-4" />
                  </span>
                </Link>
              ))}
            </div>
          </div>

          {filteredPlayers.length === 0 && (
            <div className="mt-6 rounded-2xl border border-dashed border-six-ink/10 bg-six-surface p-10 text-center">
              <FiTarget className="mx-auto h-8 w-8 text-six-mag" />
              <p className="mt-3 font-semibold text-six-ink">
                No encontramos jugadores
              </p>
              <p className="mt-1 text-sm text-six-mut">
                Prueba con otro nickname o nombre.
              </p>
            </div>
          )}
        </section>
      </main>
    </div>
  );
};
