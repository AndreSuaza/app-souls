"use client";

import Link from "next/link";
import clsx from "clsx";
import { useMemo, useState } from "react";
import { IoArrowDown, IoArrowUp } from "react-icons/io5";
import { adminCardClass } from "@/components/admin/ui/admin-styles";

export type DashboardTableColumn = {
  key: string;
  label: string;
  numeric?: boolean;
  suffix?: string;
};

export type DashboardTableRow = Record<string, string | number> & {
  href?: string;
};

const numberFormat = new Intl.NumberFormat("es-CO", {
  maximumFractionDigits: 1,
});

const PAGE_SIZE = 8;

// Tabla de ranking ordenable. La primera columna identifica la fila y, si la
// fila trae `href`, enlaza a su detalle.
export const AdminDashboardTable = ({
  title,
  subtitle,
  columns,
  rows,
  defaultSort,
  emptyLabel = "Sin datos para este periodo",
  className,
}: {
  title: string;
  subtitle?: string;
  columns: DashboardTableColumn[];
  rows: DashboardTableRow[];
  defaultSort?: string;
  emptyLabel?: string;
  className?: string;
}) => {
  const [sortKey, setSortKey] = useState(defaultSort ?? columns[1]?.key ?? "");
  const [descending, setDescending] = useState(true);
  const [expanded, setExpanded] = useState(false);

  const sorted = useMemo(() => {
    const direction = descending ? -1 : 1;
    return [...rows].sort((left, right) => {
      const a = left[sortKey];
      const b = right[sortKey];
      if (typeof a === "number" && typeof b === "number") {
        return (a - b) * direction;
      }
      return String(a ?? "").localeCompare(String(b ?? ""), "es") * direction;
    });
  }, [descending, rows, sortKey]);

  const visible = expanded ? sorted : sorted.slice(0, PAGE_SIZE);

  const toggleSort = (key: string, numeric?: boolean) => {
    if (key === sortKey) {
      setDescending((current) => !current);
      return;
    }
    setSortKey(key);
    setDescending(Boolean(numeric));
  };

  return (
    <section className={clsx(adminCardClass, "min-w-0 p-5 sm:p-6", className)}>
      <h2 className="text-base font-bold tracking-tight text-six-ink">
        {title}
      </h2>
      {subtitle && <p className="mt-1 text-sm text-six-mut">{subtitle}</p>}

      {rows.length === 0 ? (
        <p className="mt-6 rounded-xl bg-six-ink/5 px-4 py-8 text-center text-sm text-six-mut dark:bg-white/5">
          {emptyLabel}
        </p>
      ) : (
        <div className="-mx-2 mt-4 overflow-x-auto">
          <table className="w-full min-w-[420px] border-separate border-spacing-0 text-sm">
            <thead>
              <tr>
                <th className="w-10 px-2 pb-2 text-left font-label text-[11px] font-normal uppercase tracking-[0.08em] text-six-mut">
                  #
                </th>
                {columns.map((column) => {
                  const active = column.key === sortKey;
                  const SortIcon = descending ? IoArrowDown : IoArrowUp;

                  return (
                    <th
                      key={column.key}
                      aria-sort={
                        active
                          ? descending
                            ? "descending"
                            : "ascending"
                          : "none"
                      }
                      className={clsx(
                        "px-2 pb-2 font-normal",
                        column.numeric ? "text-right" : "text-left",
                      )}
                    >
                      <button
                        type="button"
                        onClick={() => toggleSort(column.key, column.numeric)}
                        className={clsx(
                          "inline-flex min-h-8 items-center gap-1 whitespace-nowrap rounded-md font-label text-[11px] uppercase tracking-[0.08em] transition-colors hover:text-six-ink",
                          active ? "text-six-ink" : "text-six-mut",
                        )}
                      >
                        {column.label}
                        {active && <SortIcon size={12} aria-hidden="true" />}
                      </button>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {visible.map((row, index) => (
                <tr
                  key={`${row[columns[0].key]}-${index}`}
                  className="transition-colors hover:bg-six-ink/5 dark:hover:bg-white/5"
                >
                  <td className="rounded-l-lg border-t border-six-ink/5 px-2 py-3 font-label text-xs text-six-mut dark:border-white/5">
                    {index + 1}
                  </td>
                  {columns.map((column, columnIndex) => {
                    const value = row[column.key];
                    const text =
                      typeof value === "number"
                        ? `${numberFormat.format(value)}${column.suffix ?? ""}`
                        : value;

                    return (
                      <td
                        key={column.key}
                        className={clsx(
                          "border-t border-six-ink/5 px-2 py-3 dark:border-white/5",
                          column.numeric
                            ? "text-right tabular-nums text-six-ink"
                            : "text-left",
                          columnIndex === 0
                            ? "max-w-[240px] truncate font-semibold text-six-ink"
                            : !column.numeric && "text-six-mut",
                          columnIndex === columns.length - 1 && "rounded-r-lg",
                        )}
                      >
                        {columnIndex === 0 && row.href ? (
                          <Link
                            href={row.href}
                            className="hover:text-six-vio hover:underline dark:hover:text-purple-300"
                          >
                            {text}
                          </Link>
                        ) : (
                          text
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {rows.length > PAGE_SIZE && (
        <button
          type="button"
          onClick={() => setExpanded((current) => !current)}
          className="mt-3 inline-flex min-h-11 items-center rounded-xl px-3 text-sm font-semibold text-six-vio hover:bg-six-vio/10 dark:text-purple-300"
        >
          {expanded ? "Ver menos" : `Ver las ${rows.length} filas`}
        </button>
      )}
    </section>
  );
};
