"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const STORAGE_KEY = "admin:battle-pass:selected";

type PassOption = { id: string; status: string };

export const readStoredBattlePassId = () => {
  try {
    return window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
};

export const pickDefaultBattlePassId = (passes: PassOption[]) =>
  passes.find((pass) => pass.status === "ACTIVE")?.id ?? passes[0]?.id ?? null;

export const storeBattlePassId = (passId: string | null) => {
  try {
    if (passId) window.localStorage.setItem(STORAGE_KEY, passId);
    else window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Sin almacenamiento disponible la selección solo vive en esta pestaña.
  }
};

// Mantiene el mismo pase elegido entre las pestañas del módulo. Por defecto
// abre el pase activo; si no hay, el más reciente.
export const useRememberedBattlePass = (passes: PassOption[]) => {
  const [selectedPassId, setSelectedPassId] = useState<string | null>(() =>
    pickDefaultBattlePassId(passes),
  );
  const restoredRef = useRef(false);

  useEffect(() => {
    if (passes.length === 0) return;
    const exists = (id: string | null) =>
      Boolean(id) && passes.some((pass) => pass.id === id);

    // La selección guardada se lee tras montar para no romper la hidratación.
    if (!restoredRef.current) {
      restoredRef.current = true;
      const stored = readStoredBattlePassId();
      if (exists(stored) && stored !== selectedPassId) {
        setSelectedPassId(stored);
        return;
      }
    }

    if (!exists(selectedPassId)) setSelectedPassId(pickDefaultBattlePassId(passes));
  }, [passes, selectedPassId]);

  const selectPass = useCallback((passId: string | null) => {
    setSelectedPassId(passId);
    storeBattlePassId(passId);
  }, []);

  return [selectedPassId, selectPass] as const;
};
