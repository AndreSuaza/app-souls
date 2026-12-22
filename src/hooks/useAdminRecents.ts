"use client";

import { useCallback, useEffect, useState } from "react";

export type AdminRecent = {
  href: string;
  label: string;
  area: string;
};

const STORAGE_KEY = "souls-admin-recents";
const CHANGE_EVENT = "souls-admin-recents-change";
const MAX_RECENTS = 6;

const readRecents = (): AdminRecent[] => {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(parsed)) return [];

    return parsed
      .filter(
        (item): item is AdminRecent =>
          typeof item?.href === "string" &&
          item.href.startsWith("/admin") &&
          typeof item?.label === "string" &&
          typeof item?.area === "string",
      )
      .slice(0, MAX_RECENTS);
  } catch {
    return [];
  }
};

// Los recientes viven solo en el navegador: son una ayuda personal y no
// justifican una escritura en la base por cada pantalla abierta.
export const useAdminRecents = () => {
  const [recents, setRecents] = useState<AdminRecent[]>([]);

  useEffect(() => {
    const sync = () => setRecents(readRecents());
    sync();
    window.addEventListener(CHANGE_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(CHANGE_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const pushRecent = useCallback((recent: AdminRecent) => {
    try {
      const next = [
        recent,
        ...readRecents().filter((item) => item.href !== recent.href),
      ].slice(0, MAX_RECENTS);
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      window.dispatchEvent(new Event(CHANGE_EVENT));
    } catch {
      // Sin almacenamiento disponible el panel funciona igual, sin recientes.
    }
  }, []);

  return { recents, pushRecent };
};
