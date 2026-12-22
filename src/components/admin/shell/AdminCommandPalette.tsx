"use client";

import { useRouter } from "next/navigation";
import clsx from "clsx";
import { useEffect, useMemo, useRef, useState } from "react";
import { IoSearchOutline } from "react-icons/io5";
import { useBodyScrollLock } from "@/hooks/useBodyScrollLock";
import {
  ADMIN_HOME_PATH,
  getAdminNavigation,
} from "@/models/admin-navigation.models";
import { useUIStore } from "@/store/ui/ui.store";

type PaletteEntry = {
  href: string;
  label: string;
  area: string;
};

const normalize = (value: string) =>
  value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("es");

export const AdminCommandPalette = ({ role }: { role: string }) => {
  const router = useRouter();
  const isOpen = useUIStore((state) => state.isAdminPaletteOpen);
  const open = useUIStore((state) => state.openAdminPalette);
  const close = useUIStore((state) => state.closeAdminPalette);
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);

  useBodyScrollLock(isOpen);

  const entries = useMemo<PaletteEntry[]>(() => {
    const list: PaletteEntry[] =
      role === "admin"
        ? [{ href: ADMIN_HOME_PATH, label: "Inicio", area: "Panel" }]
        : [];

    for (const group of getAdminNavigation(role)) {
      for (const adminModule of group.modules) {
        if (adminModule.tabs.length === 0) {
          list.push({
            href: adminModule.href,
            label: adminModule.label,
            area: group.label,
          });
        }
        for (const tab of adminModule.tabs) {
          list.push({
            href: tab.href,
            label: `${adminModule.label} · ${tab.label}`,
            area: group.label,
          });
        }
      }
    }

    list.push({ href: "/", label: "Ver sitio público", area: "Sitio" });
    return list;
  }, [role]);

  // El campo responde al instante; el filtro usa el valor con espera.
  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedQuery(query), 300);
    return () => window.clearTimeout(timer);
  }, [query]);

  const results = useMemo(() => {
    const terms = normalize(debouncedQuery).split(/\s+/).filter(Boolean);
    if (terms.length === 0) return entries;

    return entries.filter((entry) => {
      const haystack = normalize(`${entry.area} ${entry.label}`);
      return terms.every((term) => haystack.includes(term));
    });
  }, [debouncedQuery, entries]);

  useEffect(() => {
    setActiveIndex(0);
  }, [results]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        if (useUIStore.getState().isAdminPaletteOpen) close();
        else open();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [close, open]);

  useEffect(() => {
    if (!isOpen) return;
    setQuery("");
    setDebouncedQuery("");
    inputRef.current?.focus();
  }, [isOpen]);

  if (!isOpen) return null;

  const go = (entry: PaletteEntry | undefined) => {
    if (!entry) return;
    close();
    router.push(entry.href);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Búsqueda rápida"
      className="fixed inset-0 z-[70] flex items-start justify-center bg-six-night/60 px-3 pt-[10vh] font-display"
      onClick={close}
    >
      <div
        className="flex max-h-[75vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-six-pop dark:border-tournament-dark-border dark:bg-tournament-dark-surface"
        onClick={(event) => event.stopPropagation()}
      >
        <label className="flex items-center gap-3 border-b border-slate-200 px-4 dark:border-tournament-dark-border">
          <IoSearchOutline
            size={18}
            aria-hidden="true"
            className="shrink-0 text-slate-500"
          />
          <span className="sr-only">Ir a una sección del panel</span>
          <input
            ref={inputRef}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Escape") close();
              if (event.key === "ArrowDown") {
                event.preventDefault();
                setActiveIndex((index) =>
                  Math.min(index + 1, results.length - 1),
                );
              }
              if (event.key === "ArrowUp") {
                event.preventDefault();
                setActiveIndex((index) => Math.max(index - 1, 0));
              }
              if (event.key === "Enter") go(results[activeIndex]);
            }}
            placeholder="Ir a una sección del panel"
            autoComplete="off"
            className="min-h-14 w-full bg-transparent text-base text-six-ink outline-none focus-visible:outline-none placeholder:text-slate-500"
          />
          <kbd className="shrink-0 font-label text-[11px] text-slate-500">
            Esc
          </kbd>
        </label>

        <ul className="min-h-0 flex-1 overflow-y-auto p-2">
          {results.length === 0 && (
            <li className="px-3 py-6 text-center text-sm text-slate-600 dark:text-slate-400">
              Ninguna sección coincide con la búsqueda.
            </li>
          )}
          {results.map((entry, index) => (
            <li key={`${entry.area}-${entry.href}`}>
              <button
                type="button"
                onClick={() => go(entry)}
                onMouseEnter={() => setActiveIndex(index)}
                className={clsx(
                  "flex min-h-11 w-full items-center justify-between gap-3 rounded-lg px-3 text-left text-sm",
                  index === activeIndex
                    ? "bg-six-vio/10 text-six-ink dark:bg-six-vio/30"
                    : "text-slate-700 dark:text-slate-300",
                )}
              >
                <span className="truncate font-semibold">{entry.label}</span>
                <span className="shrink-0 font-label text-[11px] uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  {entry.area}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
};
