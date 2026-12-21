"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession } from "next-auth/react";
import { signOutOnce } from "@/lib/client-sign-out";
import { useEffect, useRef, useState } from "react";
import clsx from "clsx";
import {
  IoChevronDown,
  IoLogInOutline,
  IoMenu,
  IoLogOutOutline,
  IoSettingsOutline,
  IoPersonCircleOutline,
} from "react-icons/io5";
import { SixButton } from "@/components/ui/six/SixButton";
import { Routes, type Route } from "@/models/routes.models";
import { useUIStore } from "@/store";
import { getAvatarUrl } from "@/utils/avatar-image";

const visibleRoutes = Routes.filter((route) => route.name !== "");

// Una sección está activa si la ruta actual es la suya o la de alguno de sus hijos.
const isRouteActive = (route: Route, pathname: string): boolean => {
  if (route.menu?.length) {
    return route.menu.some((item) => isRouteActive(item, pathname));
  }
  if (!route.path || route.external) return false;
  return pathname === route.path || pathname.startsWith(`${route.path}/`);
};

const navItemClassName = (isActive: boolean, isOpen: boolean) =>
  clsx(
    "inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-sm font-semibold tracking-tight transition-colors xl:px-3.5",
    "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-six-vio",
    isActive
      ? "bg-six-ink text-six-paper"
      : isOpen
        ? "bg-six-ink/10"
        : "hover:bg-six-ink/10",
  );

const dropdownClassName =
  "min-w-[220px] rounded-2xl bg-six-surface p-2 shadow-six-pop ring-1 ring-six-ink/10 motion-safe:animate-six-drop";

const dropdownItemClassName =
  "block w-full rounded-xl px-3 py-2 text-left text-sm font-semibold tracking-tight transition-colors hover:bg-six-ink/10 focus-visible:bg-six-ink/10 focus-visible:outline-none";

export const TopMenu = () => {
  const isSideMenuOpen = useUIStore((state) => state.isSideMenuOpen);
  const openMenu = useUIStore((state) => state.openSideMenu);
  const [openRouteName, setOpenRouteName] = useState<string | null>(null);
  const [pinnedRouteName, setPinnedRouteName] = useState<string | null>(null);
  const [openProfile, setOpenProfile] = useState(false);
  const closeMenuTimeoutRef = useRef<number | null>(null);
  const navListRef = useRef<HTMLUListElement | null>(null);
  const profileRef = useRef<HTMLDivElement | null>(null);
  const pathname = usePathname();
  const { data: session } = useSession();

  const adminShortcut = (() => {
    const role = session?.user?.role;
    if (role === "admin") return { label: "Administrar", href: "/admin" };
    if (role === "store") return { label: "Torneos", href: "/admin/torneos" };
    if (role === "news") return { label: "Noticias", href: "/admin/noticias" };
    return null;
  })();

  const clearCloseMenuTimeout = () => {
    if (closeMenuTimeoutRef.current !== null) {
      window.clearTimeout(closeMenuTimeoutRef.current);
      closeMenuTimeoutRef.current = null;
    }
  };

  const closeRouteMenu = () => {
    clearCloseMenuTimeout();
    setOpenRouteName(null);
    setPinnedRouteName(null);
  };

  // Al salir con el cursor se espera un instante para no cerrar el submenú
  // mientras se cruza hacia él. Un submenú fijado con clic no se cierra así.
  const scheduleCloseMenu = () => {
    if (pinnedRouteName) return;

    clearCloseMenuTimeout();
    closeMenuTimeoutRef.current = window.setTimeout(() => {
      setOpenRouteName(null);
      closeMenuTimeoutRef.current = null;
    }, 140);
  };

  useEffect(() => {
    const handlePointerDown = (event: MouseEvent) => {
      const target = event.target as Node;
      if (!profileRef.current?.contains(target)) setOpenProfile(false);
      if (!navListRef.current?.contains(target)) {
        setOpenRouteName(null);
        setPinnedRouteName(null);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpenProfile(false);
      setOpenRouteName(null);
      setPinnedRouteName(null);
    };

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  useEffect(() => {
    return () => {
      if (closeMenuTimeoutRef.current !== null) {
        window.clearTimeout(closeMenuTimeoutRef.current);
      }
    };
  }, []);

  const handleSignOut = async () => {
    await signOutOnce();
  };

  const handleRouteClick = (route: Route) => {
    if (openRouteName === route.name && pinnedRouteName === route.name) {
      closeRouteMenu();
      return;
    }

    clearCloseMenuTimeout();
    setOpenRouteName(route.name);
    setPinnedRouteName(route.name);
  };

  return (
    <header className="sticky top-0 z-50 bg-six-paper shadow-[0_1px_0_rgb(var(--six-ink)/0.1)] font-display text-six-ink">
      <nav
        aria-label="Navegación principal"
        className="flex h-[68px] items-center justify-between gap-4 px-4 sm:px-6 lg:h-[64px] lg:px-8"
      >
        <div className="flex h-full min-w-0 items-center gap-5 xl:gap-8">
          <Link
            href="/"
            title="Ir al inicio"
            className="flex min-w-0 items-center gap-2.5 rounded-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-six-vio"
            onMouseEnter={closeRouteMenu}
          >
            <Image
              src="/souls-in-xtinction-logo-sm.png"
              alt="Logo Souls In Xtinction"
              title="Souls In Xtinction | TCG"
              className="h-10 w-10 shrink-0"
              width={40}
              height={40}
              priority
            />
            <span className="truncate text-lg font-extrabold tracking-[-0.03em] lg:hidden xl:inline">
              Souls In Xtinction
            </span>
          </Link>

          <ul ref={navListRef} className="hidden h-full items-center gap-0.5 lg:flex">
            {visibleRoutes.map((route) => {
              const isOpen = openRouteName === route.name;
              const isActive = isRouteActive(route, pathname);

              if (!route.menu?.length) {
                return (
                  <li key={route.name} onMouseEnter={closeRouteMenu}>
                    <Link
                      href={route.path ?? "/"}
                      title={`Ir a ${route.name}`}
                      target={route.external ? "_blank" : undefined}
                      rel={route.external ? "noopener noreferrer" : undefined}
                      aria-current={isActive ? "page" : undefined}
                      className={navItemClassName(isActive, false)}
                    >
                      {route.navTone === "gold" && !isActive && (
                        <span
                          aria-hidden="true"
                          className="h-2 w-2 rounded-full bg-six-pink"
                        />
                      )}
                      {route.name}
                    </Link>
                  </li>
                );
              }

              return (
                <li
                  key={route.name}
                  className="relative flex h-full items-center"
                  onMouseEnter={() => {
                    clearCloseMenuTimeout();
                    setPinnedRouteName((current) =>
                      current === route.name ? current : null,
                    );
                    setOpenRouteName(route.name);
                  }}
                  onMouseLeave={scheduleCloseMenu}
                >
                  <button
                    type="button"
                    title={`Abrir menú ${route.name}`}
                    aria-expanded={isOpen}
                    onClick={() => handleRouteClick(route)}
                    className={navItemClassName(isActive, isOpen)}
                  >
                    {route.name}
                    <IoChevronDown
                      aria-hidden="true"
                      className={clsx(
                        "h-3.5 w-3.5 transition-transform duration-200",
                        isOpen && "rotate-180",
                      )}
                    />
                  </button>

                  {isOpen && (
                    <div className="absolute left-0 top-full z-10 -mt-2 pt-1">
                      <ul className={dropdownClassName}>
                        {route.menu.map((item) =>
                          item.path ? (
                            <li key={item.name}>
                              <Link
                                href={item.path}
                                title={`Ir a ${item.name}`}
                                target={item.external ? "_blank" : undefined}
                                rel={
                                  item.external
                                    ? "noopener noreferrer"
                                    : undefined
                                }
                                onClick={closeRouteMenu}
                                aria-current={
                                  isRouteActive(item, pathname)
                                    ? "page"
                                    : undefined
                                }
                                className={clsx(
                                  dropdownItemClassName,
                                  isRouteActive(item, pathname) &&
                                    "bg-six-ink/10",
                                )}
                              >
                                {item.name}
                              </Link>
                            </li>
                          ) : null,
                        )}
                      </ul>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </div>

        <div className="hidden items-center gap-4 lg:flex">
          {session ? (
            <div className="relative" ref={profileRef}>
              <button
                type="button"
                onClick={() => setOpenProfile((current) => !current)}
                onMouseEnter={closeRouteMenu}
                className="flex h-10 items-center gap-2 rounded-full bg-six-surface pl-1.5 pr-3.5 text-sm font-bold tracking-tight ring-1 ring-six-ink/15 transition hover:ring-six-ink/40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-six-vio"
                title="Abrir menú de cuenta"
                aria-expanded={openProfile}
              >
                {session.user.image ? (
                  <Image
                    src={getAvatarUrl(session.user.image)}
                    alt="Imagen de perfil"
                    title={`Avatar de ${session.user.nickname ?? "usuario"}`}
                    className="h-7 w-7 rounded-full object-cover"
                    width={56}
                    height={56}
                  />
                ) : (
                  <IoPersonCircleOutline className="h-7 w-7" />
                )}
                <span className="max-w-[120px] truncate">
                  {session.user.nickname ?? "Cuenta"}
                </span>
              </button>

              {openProfile && (
                <ul
                  className={clsx(
                    dropdownClassName,
                    "absolute right-0 top-full mt-2",
                  )}
                >
                  <li>
                    <Link
                      href="/perfil"
                      title="Ir a tu perfil"
                      onClick={() => setOpenProfile(false)}
                      className={clsx(dropdownItemClassName, "flex items-center gap-2.5")}
                    >
                      <IoPersonCircleOutline className="h-5 w-5 shrink-0" />
                      Tu perfil
                    </Link>
                  </li>
                  {adminShortcut && (
                    <li>
                      <Link
                        href={adminShortcut.href}
                        title={`Ir a ${adminShortcut.label}`}
                        onClick={() => setOpenProfile(false)}
                        className={clsx(dropdownItemClassName, "flex items-center gap-2.5")}
                      >
                        <IoSettingsOutline className="h-5 w-5 shrink-0" />
                        {adminShortcut.label}
                      </Link>
                    </li>
                  )}
                  <li>
                    <button
                      type="button"
                      onClick={handleSignOut}
                      title="Cerrar sesión"
                      className={clsx(
                        dropdownItemClassName,
                        "flex items-center gap-2.5 text-red-600 dark:text-red-300",
                      )}
                    >
                      <IoLogOutOutline className="h-5 w-5 shrink-0" />
                      Cerrar sesión
                    </button>
                  </li>
                </ul>
              )}
            </div>
          ) : (
            <SixButton
              href="/auth/login"
              title="Iniciar sesión"
              size="sm"
              icon={<IoLogInOutline />}
              onClick={closeRouteMenu}
            >
              Iniciar sesión
            </SixButton>
          )}
        </div>

        <button
          type="button"
          className="inline-flex h-10 shrink-0 items-center gap-2 rounded-full bg-six-surface pl-1.5 pr-3.5 text-sm font-bold tracking-tight ring-1 ring-six-ink/15 transition hover:ring-six-ink/40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-six-vio lg:hidden"
          onClick={openMenu}
          title="Abrir menú"
          aria-haspopup="dialog"
          aria-expanded={isSideMenuOpen}
        >
          <span
            aria-hidden="true"
            className="flex h-7 w-7 items-center justify-center rounded-full bg-six-pink text-white"
          >
            <IoMenu className="h-4 w-4" />
          </span>
          Menú
        </button>
      </nav>
    </header>
  );
};
