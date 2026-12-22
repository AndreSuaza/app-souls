"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import clsx from "clsx";
import { useEffect, useMemo } from "react";
import type { IconType } from "react-icons";
import {
  IoBagHandleOutline,
  IoCalendarOutline,
  IoCloseOutline,
  IoGameControllerOutline,
  IoGiftOutline,
  IoHomeOutline,
  IoImagesOutline,
  IoLayersOutline,
  IoNewspaperOutline,
  IoPeopleOutline,
  IoRibbonOutline,
  IoSearchOutline,
  IoTimeOutline,
  IoTrophyOutline,
} from "react-icons/io5";
import { TbCards } from "react-icons/tb";
import { useAdminRecents } from "@/hooks/useAdminRecents";
import { useBodyScrollLock } from "@/hooks/useBodyScrollLock";
import {
  ADMIN_HOME_PATH,
  findAdminActiveTab,
  findAdminModule,
  getAdminLandingPath,
  getAdminNavigation,
} from "@/models/admin-navigation.models";
import { useUIStore } from "@/store/ui/ui.store";

const MODULE_ICONS: Record<string, IconType> = {
  cartas: TbCards,
  productos: IoBagHandleOutline,
  medios: IoImagesOutline,
  torneos: IoTrophyOutline,
  eventos: IoCalendarOutline,
  temporadas: IoRibbonOutline,
  usuarios: IoPeopleOutline,
  mazos: IoLayersOutline,
  noticias: IoNewspaperOutline,
  pase: IoGiftOutline,
  simulador: IoGameControllerOutline,
};

const itemClass = (active: boolean) =>
  clsx(
    "flex min-h-11 items-center gap-2.5 rounded-lg px-2.5 text-sm transition-colors",
    active
      ? "bg-six-vio/10 font-semibold text-six-vio dark:bg-six-vio/30 dark:text-white"
      : "font-medium text-six-mut hover:bg-six-ink/5 hover:text-six-ink dark:hover:bg-white/5",
  );

export const AdminShellSidebar = ({ role }: { role: string }) => {
  const pathname = usePathname() ?? "";
  const isOpen = useUIStore((state) => state.isTournamentSidebarOpen);
  const close = useUIStore((state) => state.closeTournamentSidebar);
  const openPalette = useUIStore((state) => state.openAdminPalette);
  const { recents, pushRecent } = useAdminRecents();
  const navigation = useMemo(() => getAdminNavigation(role), [role]);
  const current = findAdminModule(navigation, pathname);
  const isHome = pathname === ADMIN_HOME_PATH || pathname === "/admin/";

  useBodyScrollLock(isOpen);

  // Cada pantalla visitada entra a Recientes con el nombre de su pestaña.
  useEffect(() => {
    const match = findAdminModule(getAdminNavigation(role), pathname);
    if (!match) return;

    const tab = findAdminActiveTab(match.module, pathname);
    pushRecent({
      href: pathname,
      label: tab ? tab.label : "Detalle",
      area: match.module.label,
    });
  }, [pathname, pushRecent, role]);

  return (
    <>
      {isOpen && (
        <button
          type="button"
          aria-label="Cerrar menú"
          onClick={close}
          className="fixed inset-0 z-40 bg-six-night/50 lg:hidden"
        />
      )}

      <aside
        id="admin-sidebar"
        className={clsx(
          "fixed inset-y-0 left-0 z-50 flex w-72 max-w-[85vw] flex-col border-r border-slate-200 dark:border-tournament-dark-border bg-six-surface font-display text-six-ink transition-transform duration-200 ease-out motion-reduce:transition-none lg:sticky lg:top-0 lg:z-auto lg:h-screen lg:w-64 lg:max-w-none lg:translate-x-0",
          isOpen ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <div className="flex items-center justify-between gap-2 px-4 pb-3 pt-4">
          <Link
            href={getAdminLandingPath(role)}
            onClick={close}
            className="flex min-w-0 items-center gap-2.5"
          >
            <Image
              src="/souls-in-xtinction-logo-sm.png"
              alt=""
              width={56}
              height={56}
              className="h-8 w-8 shrink-0 rounded-full object-cover"
            />
            <span className="truncate text-[15px] font-bold">Souls Admin</span>
          </Link>
          <button
            type="button"
            onClick={close}
            aria-label="Cerrar menú"
            className="-mr-2 inline-flex h-11 w-11 items-center justify-center rounded-lg text-six-mut hover:bg-six-ink/10 lg:hidden"
          >
            <IoCloseOutline size={22} aria-hidden="true" />
          </button>
        </div>

        <div className="px-3">
          <button
            type="button"
            onClick={() => {
              close();
              openPalette();
            }}
            className="flex min-h-11 w-full items-center gap-2 rounded-lg border border-slate-300 bg-six-surface px-3 text-left text-sm text-six-mut transition-colors hover:border-six-vio dark:border-tournament-dark-border dark:bg-white/5"
          >
            <IoSearchOutline size={17} aria-hidden="true" />
            <span className="flex-1">Búsqueda rápida…</span>
            <kbd className="font-label text-[11px]">Ctrl K</kbd>
          </button>
        </div>

        <nav
          aria-label="Panel de administración"
          className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-3 py-4"
        >
          {role === "admin" && (
            <Link
              href={ADMIN_HOME_PATH}
              onClick={close}
              aria-current={isHome ? "page" : undefined}
              className={itemClass(isHome)}
            >
              <IoHomeOutline size={18} aria-hidden="true" />
              Inicio
            </Link>
          )}

          {navigation.map((group) => (
            <section key={group.id} className="flex flex-col gap-0.5">
              <h2 className="px-2.5 pb-1 font-label text-[11px] uppercase tracking-[0.08em] text-six-mut">
                {group.label}
              </h2>
              {group.modules.map((adminModule) => {
                const Icon = MODULE_ICONS[adminModule.id] ?? IoHomeOutline;
                const active = current?.module.id === adminModule.id;

                return (
                  <Link
                    key={adminModule.id}
                    href={adminModule.href}
                    onClick={close}
                    aria-current={active ? "page" : undefined}
                    className={itemClass(active)}
                  >
                    <Icon size={18} aria-hidden="true" />
                    {adminModule.label}
                  </Link>
                );
              })}
            </section>
          ))}

          {recents.length > 0 && (
            <section className="flex flex-col gap-0.5">
              <h2 className="flex items-center gap-1.5 px-2.5 pb-1 font-label text-[11px] uppercase tracking-[0.08em] text-six-mut">
                <IoTimeOutline size={13} aria-hidden="true" />
                Recientes
              </h2>
              {recents.slice(0, 4).map((recent) => (
                <Link
                  key={recent.href}
                  href={recent.href}
                  onClick={close}
                  className="flex min-h-11 flex-col justify-center rounded-lg px-2.5 text-sm text-six-ink hover:bg-six-ink/5 dark:hover:bg-white/5"
                >
                  <span className="truncate font-medium">{recent.area}</span>
                  <span className="truncate text-xs text-six-mut">
                    {recent.label}
                  </span>
                </Link>
              ))}
            </section>
          )}
        </nav>
      </aside>
    </>
  );
};
