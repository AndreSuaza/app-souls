"use client";

import { MediaTabPanel } from "./MediaTabPanel";

import Link from "next/link";
import clsx from "clsx";
import { useState } from "react";
import {
  IoBagHandleOutline,
  IoCalendarOutline,
  IoImageOutline,
  IoImagesOutline,
  IoKeyOutline,
  IoNewspaperOutline,
  IoPersonCircleOutline,
} from "react-icons/io5";
import { AdminMediaManager } from "@/components/media/admin/AdminMediaManager";
import { ProfileMediaManager } from "@/components/media/admin/ProfileMediaManager";
import { CosmeticCodesManager } from "@/components/media/admin/CosmeticCodesManager";

const mediaGroups = [
  {
    id: "cosmetics",
    label: "Cosméticos",
    href: "/admin/medios?section=cosmetics",
    icon: IoPersonCircleOutline,
  },
  {
    id: "codes",
    label: "Códigos de canje",
    href: "/admin/medios?section=codes",
    icon: IoKeyOutline,
  },
  {
    id: "news",
    label: "Noticias",
    href: "/admin/medios?group=news",
    icon: IoNewspaperOutline,
  },
  {
    id: "events",
    label: "Eventos",
    href: "/admin/medios?group=events",
    icon: IoCalendarOutline,
  },
  {
    id: "products",
    label: "Productos",
    href: "/admin/medios?group=products",
    icon: IoBagHandleOutline,
  },
] as const;

const cosmeticTabs = [
  {
    id: "avatars",
    label: "Avatares",
    section: "profile-avatars",
    type: "AVATAR",
    icon: IoPersonCircleOutline,
  },
  {
    id: "banners",
    label: "Banners",
    section: "profile-banners",
    type: "BANNER",
    icon: IoImageOutline,
  },
  {
    id: "frames",
    label: "Marcos",
    section: "profile-frames",
    type: "FRAME",
    icon: IoImagesOutline,
  },
  {
    id: "stickers",
    label: "Stickers",
    section: "profile-stickers",
    type: "STICKER",
    icon: IoImagesOutline,
  },
] as const;

type MediaView = (typeof mediaGroups)[number]["id"];
type CosmeticTab = (typeof cosmeticTabs)[number];

type Props = {
  initialView?: MediaView;
  cosmeticId?: string;
};

export const AdminMediaHub = ({ initialView = "news", cosmeticId }: Props) => {
  const [activeCosmeticTabId, setActiveCosmeticTabId] = useState<
    CosmeticTab["id"]
  >(cosmeticTabs[0].id);
  const activeCosmeticTab =
    cosmeticTabs.find((tab) => tab.id === activeCosmeticTabId) ?? cosmeticTabs[0];
  const isCosmetics = initialView === "cosmetics";

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h1 className="text-2xl font-semibold tracking-tight text-six-ink">
          Imágenes y cosméticos
        </h1>
        <p className="text-sm text-six-mut">
          Gestiona las imágenes almacenadas y los cosméticos del perfil desde un
          mismo módulo.
        </p>
      </header>

      <div>
        <div className="flex flex-wrap items-end gap-2 border-b border-slate-200 dark:border-tournament-dark-border">
          {mediaGroups.map((group) => {
            const isActive = group.id === initialView;
            const Icon = group.icon;

            return (
              <Link
                key={group.id}
                href={group.href}
                aria-current={isActive ? "page" : undefined}
                className={clsx(
                  "relative -mb-px inline-flex items-center gap-2 rounded-t-xl border border-b-0 px-4 py-2 text-sm font-semibold transition",
                  isActive
                    ? "border-six-vio bg-six-surface text-six-vio dark:border-tournament-dark-border"
                    : "border-slate-200 bg-six-ink/5 text-six-mut hover:border-six-vio hover:text-six-ink dark:border-tournament-dark-border dark:bg-white/5 dark:hover:bg-white/10",
                )}
              >
                <Icon className="h-4 w-4" />
                <span>{group.label}</span>
              </Link>
            );
          })}
        </div>

        {isCosmetics ? (
          <MediaTabPanel>
            <div className="flex flex-wrap gap-2">
              {cosmeticTabs.map((tab) => {
                const Icon = tab.icon;
                const isActive = tab.id === activeCosmeticTabId;

                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveCosmeticTabId(tab.id)}
                    className={clsx(
                      "inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-xs font-semibold uppercase tracking-wide",
                      isActive
                        ? "border-six-vio bg-six-vio/10 text-six-vio dark:bg-six-vio/20"
                        : "border-slate-200 bg-six-surface text-six-mut dark:border-tournament-dark-border",
                    )}
                  >
                    <Icon className="h-4 w-4" />
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <ProfileMediaManager
              section={activeCosmeticTab.section}
              type={activeCosmeticTab.type}
            />
          </MediaTabPanel>
        ) : initialView === "codes" ? (
          <CosmeticCodesManager key={cosmeticId} initialId={cosmeticId} />
        ) : (
          <AdminMediaManager
            key={initialView}
            initialGroup={initialView}
            showGroupTabs={false}
            showHeader={false}
          />
        )}
      </div>
    </div>
  );
};
