"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { IoCalendarOutline } from "react-icons/io5";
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
  { value: "finished", label: "Finalizados" },
];

export function PublicTournamentsList({ tournaments }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [activeFilter, setActiveFilter] = useState<FilterKey>("all");
  const [selectedDate, setSelectedDate] = useState("");
  const prevFilterRef = useRef(activeFilter);
  const dateInputRef = useRef<HTMLInputElement>(null);

  const todayIso = useMemo(() => new Date().toISOString().slice(0, 10), []);
  const minDate = "2025-12-01";

  const handleDatePickerOpen = () => {
    const input = dateInputRef.current;
    if (!input) return;

    // Abrimos el selector desde el contenedor para que toda el área sea clicable.
    const pickerInput = input as HTMLInputElement & { showPicker?: () => void };
    if (typeof pickerInput.showPicker === "function") {
      pickerInput.showPicker();
      return;
    }

    input.focus();
    input.click();
  };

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
      return new Date(b.date).getTime() - new Date(a.date).getTime();
    });
  }, [tournaments]);

  const filtered = useMemo(() => {
    const byStatus =
      activeFilter === "all"
        ? ordered
        : ordered.filter((tournament) => tournament.status === activeFilter);

    if (!selectedDate) return byStatus;
    return byStatus.filter((tournament) => {
      const tournamentDay = new Date(tournament.date)
        .toISOString()
        .slice(0, 10);
      return tournamentDay === selectedDate;
    });
  }, [activeFilter, ordered, selectedDate]);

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
          Todos los torneos
        </h2>

        <PublicTournamentsFilters
          filters={filters}
          activeFilter={activeFilter}
          onChange={setActiveFilter}
          leading={
            <div className="relative">
              <input
                ref={dateInputRef}
                id="public-tournaments-date"
                type="date"
                value={selectedDate}
                min={minDate}
                max={todayIso}
                onChange={(event) => setSelectedDate(event.target.value)}
                title="Filtrar por fecha"
                aria-label="Filtrar por fecha"
                className="sr-only"
              />
              <button
                type="button"
                onClick={handleDatePickerOpen}
                aria-label="Seleccionar fecha"
                className="flex h-10 items-center gap-2 rounded-full bg-six-surface px-3.5 text-sm font-bold text-six-ink ring-1 ring-six-ink/15 transition-colors hover:ring-six-ink/40"
              >
                {selectedDate && (
                  <span className="text-xs font-semibold">{selectedDate}</span>
                )}
                <IoCalendarOutline className="h-4 w-4" />
              </button>
            </div>
          }
        />
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-six-ink/15 bg-six-surface p-10 text-center text-sm text-six-mut">
          No hay torneos disponibles por ahora.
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
