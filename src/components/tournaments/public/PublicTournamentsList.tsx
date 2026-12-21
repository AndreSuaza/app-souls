"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { PaginationLine } from "@/components/ui/pagination/paginationLine";
import { PublicTournamentsFilters } from "./PublicTournamentsFilters";
import { PublicTournamentCard } from "./PublicTournamentCard";

type TournamentStatus = "pending" | "in_progress" | "finished";

type TournamentItem = {
  id: string;
  title: string;
  date: string;
  status: TournamentStatus;
  storeName?: string | null;
  playersCount?: number;
  tierName?: string | null;
};

type FilterKey = "all" | TournamentStatus;

type Props = {
  tournaments: TournamentItem[];
};

const PAGE_SIZE = 10;

const filters: Array<{ value: FilterKey; label: string }> = [
  { value: "all", label: "Todos" },
  { value: "in_progress", label: "En progreso" },
  { value: "pending", label: "Programados" },
];

export function PublicTournamentsList({ tournaments }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [activeFilter, setActiveFilter] = useState<FilterKey>("all");
  const prevFilterRef = useRef(activeFilter);

  const ordered = useMemo(() => {
    // Mantiene los finalizados al final cuando se muestran todos.
    return [...tournaments].sort((a, b) => {
      const weight = (status: TournamentStatus) => {
        if (status === "in_progress") return 0;
        if (status === "pending") return 1;
        return 2;
      };
      const weightA = weight(a.status);
      const weightB = weight(b.status);
      if (weightA !== weightB) return weightA - weightB;
      // Lo más próximo primero.
      return new Date(a.date).getTime() - new Date(b.date).getTime();
    });
  }, [tournaments]);

  const filtered = useMemo(() => {
    return activeFilter === "all"
      ? ordered
      : ordered.filter((tournament) => tournament.status === activeFilter);
  }, [activeFilter, ordered]);

  const pageParam = Number(searchParams.get("page") ?? 1);
  const currentPage = isNaN(pageParam) || pageParam < 1 ? 1 : pageParam;
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));

  useEffect(() => {
    if (prevFilterRef.current === activeFilter) return;
    prevFilterRef.current = activeFilter;

    // Reinicia la pagina cuando cambia el filtro.
    const params = new URLSearchParams(searchParams);
    params.set("page", "1");
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  }, [activeFilter, pathname, router, searchParams]);

  useEffect(() => {
    if (currentPage > totalPages) {
      const params = new URLSearchParams(searchParams);
      params.set("page", totalPages.toString());
      router.replace(`${pathname}?${params.toString()}`, { scroll: false });
    }
  }, [currentPage, totalPages, pathname, router, searchParams]);

  const paginated = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE;
    return filtered.slice(start, start + PAGE_SIZE);
  }, [filtered, currentPage]);

  return (
    <section className="space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <h2 className="text-4xl font-extrabold leading-none tracking-[-0.05em] text-six-ink md:text-5xl">
          En curso y próximos
        </h2>

        <PublicTournamentsFilters
          filters={filters}
          activeFilter={activeFilter}
          onChange={setActiveFilter}
        />
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-six-ink/15 bg-six-surface p-10 text-center text-sm text-six-mut">
          No hay torneos programados ni en curso por ahora.
        </div>
      ) : (
        <>
          <ul className="grid gap-3 md:grid-cols-2">
            {paginated.map((tournament) => (
              <li key={tournament.id}>
                <PublicTournamentCard tournament={tournament} />
              </li>
            ))}
          </ul>
        </>
      )}

      {totalPages > 1 && (
        <PaginationLine
          totalPages={totalPages}
          currentPage={currentPage}
          pathname={pathname}
          searchParams={searchParams}
        />
      )}
    </section>
  );
}
