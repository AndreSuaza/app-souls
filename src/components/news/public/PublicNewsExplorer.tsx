"use client";

import { useEffect, useMemo, useState } from "react";
import { IoChevronDown, IoSearchOutline } from "react-icons/io5";
import clsx from "clsx";
import type {
  NewsCategoryOption,
  PublicNewsCard,
  PublicNewsListItem,
} from "@/interfaces";
import { PaginationLine } from "@/components/ui/pagination/paginationLine";
import { PaginationStats } from "@/components/ui/pagination/PaginationStats";
import type { ReadonlyURLSearchParams } from "next/navigation";
import { SixSectionHeading } from "@/components/ui/six/SixSectionHeading";
import { NewsCarouselCard } from "./NewsCarouselCard";

type Props = {
  news: PublicNewsListItem[];
  categories: NewsCategoryOption[];
};

type DateFilter = "all" | "today" | "last7" | "last30" | "last90" | "thisMonth";

const DATE_OPTIONS: Array<{ value: DateFilter; label: string }> = [
  { value: "all", label: "Todas" },
  { value: "today", label: "Hoy" },
  { value: "last7", label: "Últimos 7 días" },
  { value: "last30", label: "Últimos 30 días" },
  { value: "last90", label: "Últimos 90 días" },
  { value: "thisMonth", label: "Este mes" },
];

const PAGE_SIZE = 9;
const EMPTY_SEARCH_PARAMS = new URLSearchParams() as ReadonlyURLSearchParams;

const normalizeText = (value: string) => value.trim().toUpperCase();

const resolveDate = (item: PublicNewsListItem) =>
  new Date(item.publishedAt ?? item.createdAt);

const formatStatsRange = (page: number, perPage: number, total: number) => {
  if (total <= 0) return "0-0 de 0";
  const start = (page - 1) * perPage + 1;
  const end = Math.min(page * perPage, total);
  return `${start}-${end} de ${total}`;
};

const mapToPublicCard = (item: PublicNewsListItem): PublicNewsCard => ({
  id: item.id,
  slug: item.slug,
  title: item.title,
  shortSummary: item.shortSummary,
  featuredImage: item.cardImage,
  cardImage: item.cardImage,
  publishedAt: item.publishedAt,
  newCategoryId: item.newCategoryId,
  categoryName: item.categoryName,
});

export const PublicNewsExplorer = ({ news, categories }: Props) => {
  const [inputValue, setInputValue] = useState("");
  const [query, setQuery] = useState("");
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [dateFilter, setDateFilter] = useState<DateFilter>("all");
  const [currentPage, setCurrentPage] = useState(1);

  const categoryOptions = useMemo(
    () =>
      categories
        .map((item) => ({
          id: item.id,
          name: item.name,
        }))
        .sort((a, b) => a.name.localeCompare(b.name, "es")),
    [categories],
  );

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      setQuery(inputValue);
    }, 300);

    return () => window.clearTimeout(timeoutId);
  }, [inputValue]);

  useEffect(() => {
    setCurrentPage(1);
  }, [query, selectedCategories, dateFilter]);

  const filteredBySearchDate = useMemo(() => {
    const term = normalizeText(query);
    const now = new Date();
    const startOfToday = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate(),
    );
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    const matchesDate = (value?: string | null, fallback?: string) => {
      if (dateFilter === "all") return true;
      const base = value ?? fallback;
      if (!base) return false;
      const parsed = new Date(base);
      if (Number.isNaN(parsed.getTime())) return false;

      switch (dateFilter) {
        case "today":
          return parsed >= startOfToday;
        case "last7":
          return parsed >= new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        case "last30":
          return parsed >= new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        case "last90":
          return parsed >= new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
        case "thisMonth":
          return parsed >= startOfMonth;
        default:
          return true;
      }
    };

    return news
      .filter((item) => {
        if (term) {
          const titleMatch = normalizeText(item.title).includes(term);
          const subtitleMatch = normalizeText(item.subtitle).includes(term);
          // Permitimos buscar por tags con coincidencia parcial.
          const tagMatch = (item.tags ?? []).some((tag) =>
            normalizeText(tag).includes(term),
          );

          if (!titleMatch && !subtitleMatch && !tagMatch) {
            return false;
          }
        }

        if (!matchesDate(item.publishedAt, item.createdAt)) {
          return false;
        }

        return true;
      })
      .sort((a, b) => resolveDate(b).getTime() - resolveDate(a).getTime());
  }, [news, query, dateFilter]);

  const filtered = useMemo(() => {
    if (selectedCategories.length === 0) {
      return filteredBySearchDate;
    }
    return filteredBySearchDate.filter((item) =>
      selectedCategories.includes(item.newCategoryId),
    );
  }, [filteredBySearchDate, selectedCategories]);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    // El conteo respeta los filtros activos para mantener coherencia en el panel.
    filtered.forEach((item) => {
      counts[item.newCategoryId] = (counts[item.newCategoryId] ?? 0) + 1;
    });
    return counts;
  }, [filtered]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const paginated = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filtered.slice(start, start + PAGE_SIZE);
  }, [filtered, safePage]);

  useEffect(() => {
    if (currentPage !== safePage) {
      setCurrentPage(safePage);
    }
  }, [currentPage, safePage]);

  const handleCategoryToggle = (categoryId: string) => {
    setSelectedCategories((prev) =>
      prev.includes(categoryId)
        ? prev.filter((id) => id !== categoryId)
        : [...prev, categoryId],
    );
  };

  const statsRange = formatStatsRange(safePage, PAGE_SIZE, filtered.length);

  return (
    <section aria-label="Todas las noticias">
      <SixSectionHeading title="Todas las noticias" />

      <div className="mb-6 flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="relative lg:w-80">
          <IoSearchOutline
            aria-hidden="true"
            className="absolute left-4 top-1/2 -translate-y-1/2 text-six-mut"
          />
          <input
            value={inputValue}
            type="search"
            aria-label="Buscar noticias"
            onChange={(event) => setInputValue(event.target.value)}
            placeholder="Buscar por título o etiqueta"
            className="h-11 w-full rounded-full bg-six-surface pl-11 pr-4 text-sm text-six-ink ring-1 ring-six-ink/15 placeholder:text-six-mut focus:outline-none focus:ring-2 focus:ring-six-vio"
          />
        </div>

        <div className="relative lg:w-52">
          <select
            value={dateFilter}
            aria-label="Filtrar por fecha"
            onChange={(event) =>
              setDateFilter(event.target.value as DateFilter)
            }
            className={clsx(
              "h-11 w-full cursor-pointer appearance-none rounded-full bg-six-surface pl-4 pr-10 text-sm font-semibold text-six-ink ring-1 focus:outline-none focus:ring-2 focus:ring-six-vio",
              dateFilter !== "all" ? "ring-2 ring-six-vio" : "ring-six-ink/15",
            )}
          >
            {DATE_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.value === "all" ? "Cualquier fecha" : option.label}
              </option>
            ))}
          </select>
          <IoChevronDown
            aria-hidden="true"
            className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-six-mut"
          />
        </div>

        <PaginationStats
          rangeText={statsRange}
          entityLabel="noticias"
          className="lg:ml-auto"
        />
      </div>

      {/* Las categorías son fichas que se activan y desactivan. */}
      <ul className="mb-8 flex flex-wrap gap-2">
        {categoryOptions.map((category) => {
          const isSelected = selectedCategories.includes(category.id);
          const count = categoryCounts[category.id] ?? 0;
          return (
            <li key={category.id}>
              <button
                type="button"
                aria-pressed={isSelected}
                onClick={() => handleCategoryToggle(category.id)}
                className={clsx(
                  "inline-flex h-9 items-center gap-2 rounded-full pl-3.5 pr-2 text-sm font-semibold tracking-tight transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-six-vio",
                  isSelected
                    ? "bg-six-ink text-six-paper"
                    : "bg-six-surface text-six-ink ring-1 ring-six-ink/15 hover:ring-six-ink/40",
                )}
              >
                {category.name}
                <span
                  className={clsx(
                    "grid h-5 min-w-5 place-items-center rounded-full px-1.5 font-label text-[10px]",
                    isSelected ? "bg-six-yel text-six-night" : "bg-six-ink/10",
                  )}
                >
                  {count}
                </span>
              </button>
            </li>
          );
        })}
      </ul>

      {paginated.length === 0 ? (
        <p className="rounded-[1.75rem] bg-six-surface p-10 text-center text-six-mut shadow-six-soft">
          No hay noticias con esos filtros. Prueba con otra búsqueda o quita
          alguna categoría.
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {paginated.map((item) => (
            <NewsCarouselCard key={item.id} item={mapToPublicCard(item)} />
          ))}
        </div>
      )}

      {totalPages > 1 && (
        <PaginationLine
          className="mt-8"
          currentPage={safePage}
          totalPages={totalPages}
          searchParams={EMPTY_SEARCH_PARAMS}
          pathname=""
          onPageChange={setCurrentPage}
        />
      )}
    </section>
  );
};
