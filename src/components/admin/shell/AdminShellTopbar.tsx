"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { IoMenuOutline, IoSearchOutline } from "react-icons/io5";
import {
  ADMIN_HOME_PATH,
  findAdminActiveTab,
  findAdminModule,
  getAdminNavigation,
} from "@/models/admin-navigation.models";
import { useUIStore } from "@/store/ui/ui.store";
import {
  AdminEnvironmentBadge,
  type AdminEnvironment,
} from "./AdminEnvironmentBadge";
import { AdminProfileMenu } from "./AdminProfileMenu";

const iconButtonClass =
  "inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-six-ink transition-colors hover:bg-six-ink/10";

export const AdminShellTopbar = ({
  role,
  userLabel,
  userImage,
  environment,
}: {
  role: string;
  userLabel: string;
  userImage?: string | null;
  environment: AdminEnvironment;
}) => {
  const pathname = usePathname() ?? "";
  const openSidebar = useUIStore((state) => state.openTournamentSidebar);
  const openPalette = useUIStore((state) => state.openAdminPalette);
  const current = findAdminModule(getAdminNavigation(role), pathname);
  const tab = current ? findAdminActiveTab(current.module, pathname) : null;
  const isHome = pathname === ADMIN_HOME_PATH || pathname === "/admin/";

  return (
    <header className="sticky top-0 z-30 flex min-h-14 items-center gap-2 border-b border-slate-200 dark:border-tournament-dark-border bg-six-paper/90 px-3 font-display backdrop-blur sm:px-6 lg:px-8">
      <button
        type="button"
        onClick={openSidebar}
        aria-label="Abrir menú"
        aria-controls="admin-sidebar"
        className={`${iconButtonClass} lg:hidden`}
      >
        <IoMenuOutline size={22} aria-hidden="true" />
      </button>

      <nav
        aria-label="Ubicación"
        className="flex min-w-0 flex-1 items-center gap-1.5 text-sm text-six-mut"
      >
        {isHome && (
          <span className="font-semibold text-six-ink">Inicio</span>
        )}
        {current && (
          <>
            <span className="hidden truncate sm:inline">
              {current.group.label}
            </span>
            <span aria-hidden="true" className="hidden sm:inline">
              /
            </span>
            <Link
              href={current.module.href}
              className="truncate font-semibold text-six-ink hover:text-six-vio"
            >
              {current.module.label}
            </Link>
            {tab && current.module.tabs.length > 1 && (
              <>
                <span aria-hidden="true" className="hidden md:inline">
                  /
                </span>
                <span className="hidden truncate md:inline">{tab.label}</span>
              </>
            )}
          </>
        )}
      </nav>

      <AdminEnvironmentBadge
        environment={environment}
        className="hidden sm:inline-flex"
      />

      <button
        type="button"
        onClick={openPalette}
        aria-label="Búsqueda rápida"
        className={`${iconButtonClass} lg:hidden`}
      >
        <IoSearchOutline size={20} aria-hidden="true" />
      </button>

      <AdminProfileMenu userLabel={userLabel} userImage={userImage} />
    </header>
  );
};
