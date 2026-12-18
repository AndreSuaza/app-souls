"use client";

import Link from "next/link";
import { useSession } from "next-auth/react";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import clsx from "clsx";
import { signOutOnce } from "@/lib/client-sign-out";
import {
  IoAdd,
  IoCloseOutline,
  IoLogInOutline,
  IoLogOutOutline,
  IoLogoFacebook,
  IoLogoInstagram,
  IoLogoTiktok,
  IoLogoYoutube,
  IoPersonCircleOutline,
  IoSettingsOutline,
} from "react-icons/io5";
import { resetEloSeasonAction } from "@/actions";
import { SixButton } from "@/components/ui/six/SixButton";
import { SixTag } from "@/components/ui/six/SixTag";
import { useBodyScrollLock } from "@/hooks/useBodyScrollLock";
import { Routes, type Route } from "@/models/routes.models";
import { useAlertConfirmationStore, useToastStore, useUIStore } from "@/store";

const menuRoutes: Route[] = [
  { name: "Inicio", path: "/" },
  ...Routes.filter((route) => route.name !== ""),
];

const socialLinks = [
  {
    name: "Instagram",
    href: "https://www.instagram.com/soulsinxtinction",
    Icon: IoLogoInstagram,
    brandClassName: "bg-[linear-gradient(45deg,#f9ce34,#ee2a7b_50%,#6228d7)]",
  },
  {
    name: "Facebook",
    href: "https://www.facebook.com/soulsinxtinction",
    Icon: IoLogoFacebook,
    brandClassName: "bg-[#1877f2]",
  },
  {
    name: "YouTube",
    href: "https://www.youtube.com/@SoulsInXtinction",
    Icon: IoLogoYoutube,
    brandClassName: "bg-[#ff0000]",
  },
  {
    name: "TikTok",
    href: "https://www.tiktok.com/@soulsinxtinction",
    Icon: IoLogoTiktok,
    brandClassName: "bg-black ring-1 ring-white/25",
  },
];

const isPathActive = (path: string | undefined, pathname: string) => {
  if (!path || path.startsWith("http")) return false;
  if (path === "/") return pathname === "/";
  return pathname === path || pathname.startsWith(`${path}/`);
};

const wordClassName = (isActive: boolean) =>
  clsx(
    "flex w-full items-center justify-between gap-3 py-2 text-left text-[clamp(2.1rem,10.5vw,3.25rem)] font-extrabold leading-[1.02] tracking-[-0.045em] transition-opacity",
    "focus-visible:opacity-100 focus-visible:outline-none focus-visible:underline",
    isActive ? "opacity-100" : "opacity-70 hover:opacity-100",
  );

// Menú a pantalla completa para móvil y tableta. Conserva el nombre Sidebar
// porque los layouts y el store ya lo usan así.
export const Sidebar = () => {
  const isSideMenuOpen = useUIStore((state) => state.isSideMenuOpen);
  const closeMenu = useUIStore((state) => state.closeSideMenu);
  const showLoading = useUIStore((state) => state.showLoading);
  const hideLoading = useUIStore((state) => state.hideLoading);
  const { data: session } = useSession();
  const pathname = usePathname();
  const [expandedRouteName, setExpandedRouteName] = useState<string | null>(
    null,
  );
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const openAlertConfirmation = useAlertConfirmationStore(
    (state) => state.openAlertConfirmation,
  );
  const showToast = useToastStore((state) => state.showToast);

  useBodyScrollLock(isSideMenuOpen);

  useEffect(() => {
    if (!isSideMenuOpen) return;

    closeButtonRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeMenu();
    };

    // El menú solo existe por debajo de lg: si la ventana crece se cierra
    // para no dejar el scroll bloqueado detrás de un panel oculto.
    const desktopQuery = window.matchMedia("(min-width: 1024px)");
    const handleDesktopChange = (event: MediaQueryListEvent) => {
      if (event.matches) closeMenu();
    };

    document.addEventListener("keydown", handleKeyDown);
    desktopQuery.addEventListener("change", handleDesktopChange);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      desktopQuery.removeEventListener("change", handleDesktopChange);
    };
  }, [isSideMenuOpen, closeMenu]);

  const adminShortcut = (() => {
    const role = session?.user?.role;
    if (role === "admin") return { label: "Administrar", href: "/admin" };
    if (role === "store") return { label: "Torneos", href: "/admin/torneos" };
    if (role === "news") return { label: "Noticias", href: "/admin/noticias" };
    return null;
  })();

  const isAdmin = session?.user?.role === "admin";
  const isAdminPanel = pathname.startsWith("/admin");

  const handleClose = () => {
    setExpandedRouteName(null);
    closeMenu();
  };

  const handleSignOut = async () => {
    await signOutOnce();
    handleClose();
  };

  const handleResetElo = () => {
    openAlertConfirmation({
      text: "Reiniciar Elo de jugadores?",
      description:
        "Se guardara el Elo actual en el historico y todos los jugadores quedaran en 0.",
      action: async () => {
        try {
          showLoading("Reiniciando Elo...");
          const result = await resetEloSeasonAction({});
          hideLoading();
          if (!result.ok) return false;
          showToast(
            `Elo reiniciado. Temporada ${result.seasonNumber}.`,
            "success",
          );
          return true;
        } catch {
          hideLoading();
          return false;
        }
      },
      onError: () => {
        hideLoading();
        showToast("No se pudo reiniciar el Elo.", "error");
      },
    });
  };

  if (!isSideMenuOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Menú principal"
      className="fixed inset-0 z-[60] overflow-hidden bg-six-night/60 motion-safe:animate-six-veil lg:hidden"
    >
      <div className="absolute inset-0 flex flex-col overflow-y-auto overscroll-contain bg-six-pulse font-display text-white motion-safe:animate-six-panel">
        <div className="flex h-[68px] shrink-0 items-center justify-between px-4 sm:px-6">
          <SixTag>¿A dónde vamos?</SixTag>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={handleClose}
            title="Cerrar menú"
            className="inline-flex h-10 items-center gap-2 rounded-full bg-white pl-1.5 pr-3.5 text-sm font-bold tracking-tight text-six-night focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            <span
              aria-hidden="true"
              className="grid h-7 w-7 place-items-center rounded-full bg-six-pink text-lg text-white"
            >
              <IoCloseOutline />
            </span>
            Cerrar
          </button>
        </div>

        <nav aria-label="Secciones" className="flex-1 px-4 pt-6 sm:px-6">
          <ul>
            {menuRoutes.map((route, index) => {
              const isExpanded = expandedRouteName === route.name;
              const isActive = route.menu?.length
                ? route.menu.some((item) => isPathActive(item.path, pathname))
                : isPathActive(route.path, pathname);

              return (
                <li
                  key={route.name}
                  className="border-b border-dotted border-white/40 motion-safe:animate-six-up"
                  // El retardo depende de la posición: las palabras suben una tras otra.
                  style={{ animationDelay: `${0.14 + index * 0.05}s` }}
                >
                  {route.menu?.length ? (
                    <>
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedRouteName(isExpanded ? null : route.name)
                        }
                        aria-expanded={isExpanded}
                        title={`${isExpanded ? "Cerrar" : "Abrir"} ${route.name}`}
                        className={wordClassName(isActive || isExpanded)}
                      >
                        {route.name}
                        <IoAdd
                          aria-hidden="true"
                          className={clsx(
                            "h-8 w-8 shrink-0 transition-transform duration-300",
                            isExpanded && "rotate-45",
                          )}
                        />
                      </button>

                      {isExpanded && (
                        <ul className="pb-4 pt-1">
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
                                  onClick={handleClose}
                                  aria-current={
                                    isPathActive(item.path, pathname)
                                      ? "page"
                                      : undefined
                                  }
                                  className="block py-1.5 text-xl font-semibold tracking-tight text-white/90 hover:text-white focus-visible:underline focus-visible:outline-none motion-safe:animate-six-up"
                                >
                                  {item.name}
                                </Link>
                              </li>
                            ) : null,
                          )}
                        </ul>
                      )}
                    </>
                  ) : (
                    <Link
                      href={route.path ?? "/"}
                      title={`Ir a ${route.name}`}
                      target={route.external ? "_blank" : undefined}
                      rel={route.external ? "noopener noreferrer" : undefined}
                      onClick={handleClose}
                      aria-current={isActive ? "page" : undefined}
                      className={wordClassName(isActive)}
                    >
                      {route.name}
                    </Link>
                  )}
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="flex shrink-0 flex-col gap-5 px-4 pb-8 pt-7 sm:px-6">
          <div className="flex flex-wrap items-center gap-2.5">
            {session ? (
              <>
                <SixButton
                  href="/perfil"
                  title="Ir a tu perfil"
                  size="sm"
                  icon={<IoPersonCircleOutline />}
                  onClick={handleClose}
                >
                  Tu perfil
                </SixButton>

                {adminShortcut && (
                  <SixButton
                    href={adminShortcut.href}
                    title={`Ir a ${adminShortcut.label}`}
                    variant="dark"
                    size="sm"
                    icon={<IoSettingsOutline />}
                    onClick={handleClose}
                  >
                    {adminShortcut.label}
                  </SixButton>
                )}

                <SixButton
                  title="Cerrar sesión"
                  variant="dark"
                  size="sm"
                  icon={<IoLogOutOutline />}
                  onClick={handleSignOut}
                >
                  Cerrar sesión
                </SixButton>

                {isAdmin && isAdminPanel && (
                  <button
                    type="button"
                    onClick={handleResetElo}
                    title="Reiniciar Elo global"
                    className="font-label text-xs underline underline-offset-4"
                  >
                    Reiniciar Elo
                  </button>
                )}
              </>
            ) : (
              <SixButton
                href="/auth/login"
                title="Iniciar sesión"
                size="sm"
                icon={<IoLogInOutline />}
                onClick={handleClose}
              >
                Iniciar sesión
              </SixButton>
            )}
          </div>

          <ul className="flex gap-2.5">
            {socialLinks.map(({ name, href, Icon, brandClassName }) => (
              <li key={name}>
                <Link
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  title={name}
                  aria-label={name}
                  className={`grid h-10 w-10 place-items-center rounded-full text-lg text-white transition-transform hover:-translate-y-1 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white ${brandClassName}`}
                >
                  <Icon aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
};
