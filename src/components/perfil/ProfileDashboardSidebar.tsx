"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import clsx from "clsx";
import type { IconType } from "react-icons";
import {
  IoChevronDownOutline,
  IoColorPaletteOutline,
  IoCloseOutline,
  IoHomeOutline,
  IoGiftOutline,
  IoKeyOutline,
  IoLayersOutline,
  IoLockClosedOutline,
  IoLogOutOutline,
  IoStorefrontOutline,
  IoTrophyOutline,
} from "react-icons/io5";
import { PLAYER_COSMETIC_STORE_ENABLED } from "@/config/features";
import { useBodyScrollLock } from "@/hooks/useBodyScrollLock";
import { ButtonLogOut } from "../login/ButtonLogOut";

export type ProfileDashboardSection =
  | "general"
  | "battle-pass"
  | "avatar"
  | "banner"
  | "store"
  | "redeem"
  | "decks"
  | "tournaments"
  | "security";

type SidebarItem = {
  id: ProfileDashboardSection;
  label: string;
  description: string;
  icon: IconType;
  href?: string;
};

const sidebarItems: SidebarItem[] = [
  {
    id: "general",
    label: "General",
    description: "Resumen",
    icon: IoHomeOutline,
  },
  {
    id: "battle-pass",
    label: "Pase",
    description: "Recompensas",
    icon: IoGiftOutline,
    href: "/perfil/pase-batalla",
  },
  {
    id: "avatar",
    label: "Personalizar",
    description: "Avatar y fondo",
    icon: IoColorPaletteOutline,
  },
  {
    id: "store",
    label: "Tienda",
    description: "PV y cosméticos",
    icon: IoStorefrontOutline,
  },
  {
    id: "redeem",
    label: "Canjear código",
    description: "Desbloquea cosméticos",
    icon: IoKeyOutline,
  },
  {
    id: "decks",
    label: "Mazos",
    description: "Colección",
    icon: IoLayersOutline,
  },
  {
    id: "tournaments",
    label: "Torneos",
    description: "Historial",
    icon: IoTrophyOutline,
  },
  {
    id: "security",
    label: "Seguridad",
    description: "Contraseña",
    icon: IoLockClosedOutline,
  },
];

type Props = {
  activeSection: ProfileDashboardSection;
  onChange: (section: ProfileDashboardSection) => void;
  nickname?: string | null;
  fullName: string;
  avatarSrc: string;
  hasActiveBattlePass?: boolean;
};

export const ProfileDashboardSidebar = ({
  activeSection,
  onChange,
  nickname,
  fullName,
  avatarSrc,
  hasActiveBattlePass = true,
}: Props) => {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  useBodyScrollLock(isMobileMenuOpen);
  const visibleSidebarItems = sidebarItems.filter((item) => {
    if (!PLAYER_COSMETIC_STORE_ENABLED && item.id === "store") return false;
    if (!hasActiveBattlePass && item.id === "battle-pass") return false;
    return true;
  });

  const activeItem =
    visibleSidebarItems.find((item) => item.id === activeSection) ??
    visibleSidebarItems[0];
  const ActiveIcon = activeItem.icon;

  const handleMobileChange = (section: ProfileDashboardSection) => {
    onChange(section);
    setIsMobileMenuOpen(false);
  };

  const renderNavigationItem = (
    item: SidebarItem,
    onSelect: (section: ProfileDashboardSection) => void,
    isMobile = false,
  ) => {
    const Icon = item.icon;
    const isActive = activeSection === item.id;

    const content = (
      <>
        <span
          className={clsx(
            "flex shrink-0 items-center justify-center rounded-full transition",
            "h-10 w-10",
            isActive
              ? "bg-six-yel text-six-night"
              : "bg-six-ink/10 text-six-ink",
          )}
        >
          <Icon className="h-5 w-5" />
        </span>
        <span className="min-w-0">
          <span className="block truncate text-sm font-bold tracking-tight">
            {item.label}
          </span>
          <span className="block truncate text-xs opacity-70">
            {item.description}
          </span>
        </span>
      </>
    );
    const className = clsx(
      "group flex items-center gap-3 rounded-full p-1.5 pr-4 text-left transition duration-200",
      isMobile ? "w-full" : "min-w-[180px] lg:min-w-0 lg:w-full",
      isActive
        ? "bg-six-ink text-six-paper"
        : "text-six-ink hover:bg-six-ink/10",
    );

    if (item.href) {
      return (
        <Link
          key={item.id}
          href={item.href}
          onClick={() => {
            if (isMobile) setIsMobileMenuOpen(false);
          }}
          className={className}
        >
          {content}
        </Link>
      );
    }

    return (
      <button
        key={item.id}
        type="button"
        onClick={() => onSelect(item.id)}
        className={className}
      >
        {content}
      </button>
    );
  };

  return (
    <>
      <div className="sticky top-3 z-30 lg:hidden">
        <button
          type="button"
          onClick={() => setIsMobileMenuOpen(true)}
          aria-haspopup="dialog"
          aria-expanded={isMobileMenuOpen}
          className="flex w-full items-center justify-between rounded-full bg-six-night p-2 pr-3 text-left text-white shadow-six-pop transition"
        >
          <span className="flex min-w-0 items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-six-yel text-six-night">
              <ActiveIcon className="h-5 w-5" />
            </span>
            <span className="min-w-0">
              <span className="block font-label text-[11px] text-white/70">
                Sección del perfil
              </span>
              <span className="mt-0.5 block truncate text-base font-semibold text-white">
                {activeItem.label}
              </span>
            </span>
          </span>
          <span className="ml-3 inline-flex shrink-0 items-center gap-1 rounded-full bg-white/15 px-3 py-1.5 text-xs font-bold text-white">
            Cambiar
            <IoChevronDownOutline className="h-4 w-4" />
          </span>
        </button>
      </div>

      {isMobileMenuOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Navegación del perfil"
          className="fixed inset-0 z-[80] lg:hidden"
        >
          <button
            type="button"
            aria-label="Cerrar menú del perfil"
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => setIsMobileMenuOpen(false)}
          />

          <div className="absolute inset-x-0 bottom-0 max-h-[84vh] overflow-hidden rounded-t-3xl border border-six-ink/10 bg-six-surface shadow-2xl">
            <div className="flex items-center justify-between gap-4 border-b border-six-ink/10 p-5">
              <div className="flex min-w-0 items-center gap-3">
                <Image
                  src={avatarSrc}
                  alt={`Avatar de ${nickname || "jugador"}`}
                  title={`Avatar de ${nickname || "jugador"}`}
                  width={96}
                  height={96}
                  className="h-12 w-12 shrink-0 rounded-full object-cover ring-2 ring-six-vio"
                />
                <div className="min-w-0">
                  <p className="truncate text-lg font-extrabold tracking-[-0.03em] text-six-ink">
                    {nickname || "Jugador"}
                  </p>
                  <p className="mt-0.5 truncate text-xs text-six-mut">
                    {fullName || "Perfil Souls"}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsMobileMenuOpen(false)}
                aria-label="Cerrar"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-six-ink/10 text-six-mut transition hover:border-six-vio/40 hover:text-six-mag"
              >
                <IoCloseOutline className="h-6 w-6" />
              </button>
            </div>

            <div className="max-h-[calc(84vh-9rem)] overflow-y-auto p-3">
              <nav className="space-y-2">
                {visibleSidebarItems.map((item) =>
                  renderNavigationItem(item, handleMobileChange, true),
                )}
              </nav>
            </div>

            <div className="border-t border-six-ink/10 mb-5 px-3 py-1.5">
              <ButtonLogOut className="flex h-11 w-full items-center justify-center rounded-full bg-red-500/10 px-4 text-sm font-bold text-red-600 ring-1 ring-red-500/30 transition hover:bg-red-500/20 dark:text-red-300">
                <IoLogOutOutline className="mr-2 h-5 w-5" />
                Cerrar sesión
              </ButtonLogOut>
            </div>
          </div>
        </div>
      )}

      <aside className="hidden lg:sticky lg:top-6 lg:block lg:self-start">
        <div className="flex flex-col overflow-hidden rounded-[2rem] bg-six-surface shadow-six-soft">
          <div className="border-b border-six-ink/10 p-5">
            <div className="flex items-center gap-3">
              <Image
                  src={avatarSrc}
                  alt={`Avatar de ${nickname || "jugador"}`}
                  title={`Avatar de ${nickname || "jugador"}`}
                  width={96}
                  height={96}
                  className="h-12 w-12 shrink-0 rounded-full object-cover ring-2 ring-six-vio"
                />
              <div className="min-w-0">
                <p className="truncate text-lg font-extrabold tracking-[-0.03em] text-six-ink">
                  {nickname || "Jugador"}
                </p>
                <p className="mt-0.5 truncate text-xs text-six-mut">
                  {fullName || "Perfil Souls"}
                </p>
              </div>
            </div>
          </div>

          <nav className="p-3">
            <div className="flex gap-2 lg:block lg:space-y-1">
              {visibleSidebarItems.map((item) =>
                renderNavigationItem(item, onChange),
              )}
            </div>
          </nav>

          <div className="border-t border-six-ink/10 p-3">
            <ButtonLogOut className="flex h-11 w-full items-center justify-center rounded-full bg-red-500/10 px-4 text-sm font-bold text-red-600 ring-1 ring-red-500/30 transition hover:bg-red-500/20 dark:text-red-300">
              <IoLogOutOutline className="mr-2 h-5 w-5" />
              Cerrar sesión
            </ButtonLogOut>
          </div>
        </div>
      </aside>
    </>
  );
};
