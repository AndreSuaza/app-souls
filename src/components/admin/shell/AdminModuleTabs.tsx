"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import clsx from "clsx";
import {
  findAdminActiveTab,
  findAdminModule,
  getAdminNavigation,
} from "@/models/admin-navigation.models";

// Pestañas del módulo actual. Reemplazan al menú de dashboards y a los
// enlaces sueltos del menú lateral anterior.
export const AdminModuleTabs = ({ role }: { role: string }) => {
  const pathname = usePathname() ?? "";
  const current = findAdminModule(getAdminNavigation(role), pathname);
  const activeTab = current
    ? findAdminActiveTab(current.module, pathname)
    : null;

  if (!current || !activeTab || current.module.tabs.length < 2) return null;

  return (
    <nav
      aria-label={`Secciones de ${current.module.label}`}
      className="-mx-4 mb-6 flex gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden border-b border-slate-200 dark:border-tournament-dark-border px-4 font-display sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8"
    >
      {current.module.tabs.map((tab) => {
        const active = tab.href === activeTab.href;

        return (
          <Link
            key={tab.href}
            href={tab.href}
            aria-current={active ? "page" : undefined}
            className={clsx(
              "inline-flex min-h-11 shrink-0 items-center whitespace-nowrap border-b-2 px-3 text-sm font-semibold transition-colors",
              active
                ? "border-six-vio text-six-vio dark:border-purple-300 dark:text-white"
                : "border-transparent text-six-mut hover:text-six-ink",
            )}
          >
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
};
