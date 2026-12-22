"use client";

import Image from "next/image";
import Link from "next/link";
import clsx from "clsx";
import { useEffect, useRef, useState } from "react";
import {
  IoLogOutOutline,
  IoOpenOutline,
  IoPersonCircleOutline,
} from "react-icons/io5";
import { AdminThemeOptions } from "./AdminThemeOptions";
import { signOutOnce } from "@/lib/client-sign-out";
import { getAvatarUrl } from "@/utils/avatar-image";

const itemClass =
  "flex min-h-11 w-full items-center gap-2.5 rounded-xl px-3 text-left text-sm font-semibold tracking-tight transition-colors hover:bg-six-ink/10 focus-visible:bg-six-ink/10 focus-visible:outline-none";

// Mismo menú de cuenta que el sitio público: avatar y apodo a la derecha,
// con las acciones dentro de un desplegable.
export const AdminProfileMenu = ({
  userLabel,
  userImage,
}: {
  userLabel: string;
  userImage?: string | null;
}) => {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;

    const onPointerDown = (event: PointerEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };

    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <div className="relative shrink-0" ref={containerRef}>
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        title="Abrir menú de cuenta"
        aria-expanded={open}
        aria-haspopup="menu"
        className="flex h-10 w-10 items-center justify-center gap-2 rounded-full bg-six-surface p-0.5 text-sm font-bold tracking-tight text-six-ink ring-1 ring-six-ink/15 transition hover:ring-six-ink/40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-six-vio sm:w-auto sm:justify-start sm:py-0 sm:pl-1.5 sm:pr-3.5"
      >
        {userImage ? (
          <Image
            src={getAvatarUrl(userImage)}
            alt="Imagen de perfil"
            className="h-9 w-9 rounded-full object-cover sm:h-7 sm:w-7"
            width={56}
            height={56}
          />
        ) : (
          <IoPersonCircleOutline
            className="h-9 w-9 sm:h-7 sm:w-7"
            aria-hidden="true"
          />
        )}
        <span className="hidden max-w-[120px] truncate sm:inline">
          {userLabel || "Cuenta"}
        </span>
      </button>

      {open && (
        <ul className="absolute right-0 top-full z-40 mt-2 min-w-[220px] rounded-2xl bg-six-surface p-2 text-six-ink shadow-six-pop ring-1 ring-six-ink/10 motion-safe:animate-six-drop">
          <li>
            <Link
              href="/perfil"
              onClick={() => setOpen(false)}
              className={itemClass}
            >
              <IoPersonCircleOutline
                className="h-5 w-5 shrink-0"
                aria-hidden="true"
              />
              Tu perfil
            </Link>
          </li>
          <li>
            <Link href="/" onClick={() => setOpen(false)} className={itemClass}>
              <IoOpenOutline className="h-5 w-5 shrink-0" aria-hidden="true" />
              Ver sitio público
            </Link>
          </li>
          <li className="my-1 border-y border-six-ink/10 py-1">
            <AdminThemeOptions />
          </li>
          <li>
            <button
              type="button"
              onClick={() => void signOutOnce()}
              className={clsx(itemClass, "text-red-600 dark:text-red-300")}
            >
              <IoLogOutOutline
                className="h-5 w-5 shrink-0"
                aria-hidden="true"
              />
              Cerrar sesión
            </button>
          </li>
        </ul>
      )}
    </div>
  );
};
