"use client";

import Link from "next/link";
import { IoSearchOutline, IoTimeOutline } from "react-icons/io5";
import { useAdminRecents } from "@/hooks/useAdminRecents";
import { useUIStore } from "@/store/ui/ui.store";

export const AdminHomeSearch = () => {
  const openPalette = useUIStore((state) => state.openAdminPalette);

  return (
    <button
      type="button"
      onClick={openPalette}
      className="flex min-h-[52px] w-full max-w-3xl items-center gap-3 rounded-2xl border border-slate-300 bg-six-surface px-4 text-left text-base text-six-mut transition-colors hover:border-six-vio dark:border-tournament-dark-border"
    >
      <IoSearchOutline size={18} aria-hidden="true" />
      <span className="flex-1">Ir a una sección del panel</span>
      <kbd className="font-label text-[11px]">Ctrl K</kbd>
    </button>
  );
};

export const AdminHomeRecents = () => {
  const { recents } = useAdminRecents();

  if (recents.length === 0) {
    return (
      <p className="mt-4 text-sm text-six-mut">
        Las pantallas que abras aparecerán aquí.
      </p>
    );
  }

  return (
    <ul className="mt-2">
      {recents.slice(0, 4).map((recent) => (
        <li key={recent.href}>
          <Link
            href={recent.href}
            className="-mx-2 flex min-h-11 items-center gap-3 rounded-xl px-2 py-2 text-sm text-six-ink transition-colors hover:bg-six-ink/5 dark:hover:bg-white/5"
          >
            <IoTimeOutline
              size={18}
              aria-hidden="true"
              className="shrink-0 text-six-mut"
            />
            <span className="min-w-0 truncate">
              <span className="text-six-mut">{recent.area} / </span>
              <span className="font-semibold">{recent.label}</span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
};
