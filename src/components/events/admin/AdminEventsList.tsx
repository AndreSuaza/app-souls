"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import clsx from "clsx";
import {
  IoAddCircleOutline,
  IoSearchOutline,
  IoTrashOutline,
} from "react-icons/io5";
import { deleteEventAction } from "@/actions/events/delete-event.action";
import type {
  AdminEventListItem,
  EventStatus,
} from "@/interfaces/events.interface";
import {
  adminCardClass,
  adminFieldClass,
} from "@/components/admin/ui/admin-styles";
import { PaginationLine } from "@/components/ui/pagination/paginationLine";
import { useAlertConfirmationStore, useToastStore, useUIStore } from "@/store";

type Props = {
  events: AdminEventListItem[];
  onDeleted?: (id: string) => void;
};

type DateFilter = "all" | "upcoming" | "past" | "today" | "thisMonth";

const PAGE_SIZE = 10;

const STATUS_OPTIONS: Array<{
  value: Exclude<EventStatus, "deleted"> | "all";
  label: string;
}> = [
  { value: "all", label: "Todos" },
  { value: "draft", label: "Borrador" },
  { value: "scheduled", label: "Programado" },
  { value: "published", label: "Publicado" },
];

const DATE_OPTIONS: Array<{ value: DateFilter; label: string }> = [
  { value: "all", label: "Todas" },
  { value: "upcoming", label: "Próximas" },
  { value: "past", label: "Pasadas" },
  { value: "today", label: "Hoy" },
  { value: "thisMonth", label: "Este mes" },
];

const STATUS_STYLES: Record<EventStatus, { label: string; className: string }> =
  {
    draft: {
      label: "Borrador",
      className:
        "bg-six-ink/5 text-six-mut ring-slate-200 dark:bg-white/5 dark:ring-tournament-dark-border",
    },
    scheduled: {
      label: "Programado",
      className:
        "bg-amber-50 text-amber-700 ring-amber-200 dark:bg-amber-900/30 dark:text-amber-200 dark:ring-amber-500/30",
    },
    published: {
      label: "Publicado",
      className:
        "bg-emerald-50 text-emerald-700 ring-emerald-200 dark:bg-emerald-900/30 dark:text-emerald-200 dark:ring-emerald-500/30",
    },
    deleted: {
      label: "Eliminado",
      className:
        "bg-red-50 text-red-600 ring-red-200 dark:bg-red-900/30 dark:text-red-200 dark:ring-red-500/30",
    },
  };

const formatDate = (value: string) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Sin fecha";
  return new Intl.DateTimeFormat("es-CO", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
};

const getEventStoreLabel = (event: AdminEventListItem) => {
  if (event.stores.length === 0) return "Sin tienda";
  if (event.stores.length === 1) return event.stores[0].name;
  return `${event.stores.length} tiendas`;
};

export const AdminEventsList = ({ events, onDeleted }: Props) => {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const openConfirmation = useAlertConfirmationStore(
    (state) => state.openAlertConfirmation,
  );
  const showToast = useToastStore((state) => state.showToast);
  const showLoading = useUIStore((state) => state.showLoading);
  const hideLoading = useUIStore((state) => state.hideLoading);
  const [inputValue, setInputValue] = useState("");
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<
    Exclude<EventStatus, "deleted"> | "all"
  >("all");
  const [dateFilter, setDateFilter] = useState<DateFilter>("all");
  const prevQueryRef = useRef(query);
  const filtersRef = useRef({ status: statusFilter, date: dateFilter });

  const pageParam = Number(searchParams.get("page") ?? 1);
  const currentPage = Number.isNaN(pageParam) || pageParam < 1 ? 1 : pageParam;

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    const now = new Date();
    const startOfToday = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate(),
    );
    const endOfToday = new Date(startOfToday.getTime() + 24 * 60 * 60 * 1000);
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 1);

    const matchesDate = (value: string) => {
      if (dateFilter === "all") return true;
      const parsed = new Date(value);
      if (Number.isNaN(parsed.getTime())) return false;

      switch (dateFilter) {
        case "upcoming":
          return parsed >= now;
        case "past":
          return parsed < now;
        case "today":
          return parsed >= startOfToday && parsed < endOfToday;
        case "thisMonth":
          return parsed >= startOfMonth && parsed < endOfMonth;
        default:
          return true;
      }
    };

    return events.filter((event) => {
      if (event.status === "deleted") return false;
      if (statusFilter !== "all" && event.status !== statusFilter) {
        return false;
      }
      if (!matchesDate(event.startsAt)) return false;
      if (!term) return true;

      return [
        event.title,
        event.subtitle,
        event.badgeLabel,
        event.storeName,
        ...event.stores.flatMap((store) => [
          store.name,
          store.city,
          store.address,
        ]),
      ]
        .filter(Boolean)
        .some((value) => value?.toLowerCase().includes(term));
    });
  }, [events, query, statusFilter, dateFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      setQuery(inputValue);
    }, 300);

    return () => clearTimeout(timeoutId);
  }, [inputValue]);

  useEffect(() => {
    if (prevQueryRef.current === query) return;
    prevQueryRef.current = query;

    const params = new URLSearchParams(searchParams);
    params.set("page", "1");
    router.replace(`${pathname}?${params.toString()}`);
  }, [query, pathname, router, searchParams]);

  useEffect(() => {
    const filtersChanged =
      filtersRef.current.status !== statusFilter ||
      filtersRef.current.date !== dateFilter;

    if (!filtersChanged) return;

    filtersRef.current = { status: statusFilter, date: dateFilter };
    const params = new URLSearchParams(searchParams);
    params.set("page", "1");
    router.replace(`${pathname}?${params.toString()}`);
  }, [statusFilter, dateFilter, pathname, router, searchParams]);

  useEffect(() => {
    if (currentPage <= totalPages) return;
    const params = new URLSearchParams(searchParams);
    params.set("page", totalPages.toString());
    router.replace(`${pathname}?${params.toString()}`);
  }, [currentPage, totalPages, pathname, router, searchParams]);

  const paginated = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE;
    return filtered.slice(start, start + PAGE_SIZE);
  }, [filtered, currentPage]);

  const handleDelete = (id: string) => {
    openConfirmation({
      text: "¿Deseas eliminar este evento?",
      description: "Esta acción no se puede deshacer.",
      action: async () => {
        showLoading("Eliminando evento...");
        await deleteEventAction(id);
        hideLoading();
        return true;
      },
      onSuccess: () => {
        showToast("Evento eliminado", "success");
        onDeleted?.(id);
      },
      onError: () => {
        hideLoading();
        showToast("No se pudo eliminar el evento", "error");
      },
    });
  };

  const handleRowClick = (slug: string) => {
    router.push(`/admin/eventos/${slug}`);
  };

  return (
    <div className="space-y-4">
      <div
        className={clsx(
          adminCardClass,
          "flex flex-wrap items-center gap-2 rounded-xl p-1.5",
        )}
      >
        <div className="relative min-w-[12rem] flex-1">
          <IoSearchOutline className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-six-mut" />
          <input
            value={inputValue}
            type="search"
            aria-label="Buscar evento"
            onChange={(event) => setInputValue(event.target.value)}
            placeholder="Buscar por título, subtítulo o etiqueta"
            className={clsx(adminFieldClass, "pl-8")}
          />
        </div>
        <select
          aria-label="Estado"
          value={statusFilter}
          onChange={(event) =>
            setStatusFilter(
              event.target.value as Exclude<EventStatus, "deleted"> | "all",
            )
          }
          className={clsx(
            adminFieldClass,
            "min-w-[8rem] flex-1 sm:w-auto sm:max-w-[11rem] sm:flex-none",
            statusFilter !== "all" && "border-six-vio text-six-vio",
          )}
        >
          {STATUS_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.value === "all" ? "Todos los estados" : option.label}
            </option>
          ))}
        </select>
        <select
          aria-label="Fecha"
          value={dateFilter}
          onChange={(event) => setDateFilter(event.target.value as DateFilter)}
          className={clsx(
            adminFieldClass,
            "min-w-[8rem] flex-1 sm:w-auto sm:max-w-[11rem] sm:flex-none",
            dateFilter !== "all" && "border-six-vio text-six-vio",
          )}
        >
          {DATE_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.value === "all" ? "Todas las fechas" : option.label}
            </option>
          ))}
        </select>
        <p className="ml-auto whitespace-nowrap px-1 text-xs tabular-nums text-six-mut">
          {filtered.length} evento{filtered.length === 1 ? "" : "s"}
        </p>
        <Link
          href="/admin/eventos/crear-evento"
          className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-six-vio px-3 text-sm font-semibold text-white transition hover:bg-six-vio/90"
        >
          <IoAddCircleOutline className="h-4 w-4" />
          Crear evento
        </Link>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-200 bg-six-surface p-6 text-center text-sm text-six-mut dark:border-tournament-dark-border">
          No hay eventos para mostrar.
        </div>
      ) : (
        <>
          <div className="hidden overflow-hidden rounded-2xl border border-slate-200 bg-six-surface dark:border-tournament-dark-border md:block">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-six-paper font-label text-[11px] uppercase tracking-[0.08em] text-six-mut dark:border-tournament-dark-border">
                  <tr>
                    <th className="px-4 py-3">Evento</th>
                    <th className="px-4 py-3">Estado</th>
                    <th className="px-4 py-3">Inicio</th>
                    <th className="px-4 py-3">Tienda</th>
                    <th className="px-4 py-3">Etiqueta</th>
                    <th className="px-4 py-3 text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {paginated.map((event) => (
                    <tr
                      key={event.id}
                      role="button"
                      onClick={() => handleRowClick(event.slug)}
                      className="cursor-pointer border-b border-slate-200 text-six-ink dark:border-tournament-dark-border transition hover:bg-six-ink/5 last:border-b-0 dark:hover:bg-white/10"
                    >
                      <td className="px-4 py-3">
                        <div className="font-semibold text-six-ink">
                          {event.title}
                        </div>
                        <div className="text-xs text-six-mut">
                          {event.subtitle}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={clsx(
                            "inline-flex items-center rounded-full px-2 py-1 text-xs font-semibold ring-1 ring-inset",
                            STATUS_STYLES[event.status].className,
                          )}
                        >
                          {STATUS_STYLES[event.status].label}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs">
                        {formatDate(event.startsAt)}
                      </td>
                      <td className="px-4 py-3 text-xs">
                        {getEventStoreLabel(event)}
                      </td>
                      <td className="px-4 py-3 text-xs">
                        {event.badgeLabel ?? "Sin etiqueta"}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          title="Eliminar"
                          aria-label="Eliminar evento"
                          onClick={(clickEvent) => {
                            clickEvent.stopPropagation();
                            handleDelete(event.id);
                          }}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-six-mut transition hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-500/10 dark:hover:text-red-300"
                        >
                          <IoTrashOutline size={16} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="space-y-3 md:hidden">
            {paginated.map((event) => (
              <div
                key={event.id}
                role="button"
                onClick={() => handleRowClick(event.slug)}
                className="rounded-xl border border-slate-200 bg-six-surface p-4 transition hover:bg-six-ink/5 dark:border-tournament-dark-border dark:hover:bg-white/10"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-six-ink">
                      {event.title}
                    </p>
                    <p className="text-xs text-six-mut">{event.subtitle}</p>
                  </div>
                  <button
                    type="button"
                    title="Eliminar"
                    aria-label="Eliminar evento"
                    onClick={(clickEvent) => {
                      clickEvent.stopPropagation();
                      handleDelete(event.id);
                    }}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-six-mut transition hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-500/10 dark:hover:text-red-300"
                  >
                    <IoTrashOutline size={16} />
                  </button>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                  <span
                    className={clsx(
                      "inline-flex items-center rounded-full px-2 py-1 text-xs font-semibold ring-1 ring-inset",
                      STATUS_STYLES[event.status].className,
                    )}
                  >
                    {STATUS_STYLES[event.status].label}
                  </span>
                  <span className="text-six-mut">
                    {formatDate(event.startsAt)}
                  </span>
                </div>

                <div className="mt-3 space-y-1 text-xs text-six-mut">
                  <p>Tienda: {getEventStoreLabel(event)}</p>
                  <p>Etiqueta: {event.badgeLabel ?? "Sin etiqueta"}</p>
                </div>
              </div>
            ))}
          </div>

          <PaginationLine
            totalPages={totalPages}
            currentPage={currentPage}
            pathname={pathname}
            searchParams={searchParams}
          />
        </>
      )}
    </div>
  );
};
