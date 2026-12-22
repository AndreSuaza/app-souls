"use client";

import { useEffect, useRef, useState } from "react";
import clsx from "clsx";
import { IoSearchOutline } from "react-icons/io5";
import { adminFieldClass } from "@/components/admin/ui/admin-styles";

export const BattlePassPlayerSearch = ({
  onSearch,
}: {
  onSearch: (query: string) => void;
}) => {
  const [input, setInput] = useState("");
  const onSearchRef = useRef(onSearch);
  useEffect(() => {
    onSearchRef.current = onSearch;
  }, [onSearch]);

  useEffect(() => {
    const timeout = window.setTimeout(() => onSearchRef.current(input.trim()), 300);
    return () => window.clearTimeout(timeout);
  }, [input]);

  return (
    <div className="relative min-w-[12rem] flex-1 sm:max-w-sm">
      <IoSearchOutline className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-six-mut" />
      <input
        type="search"
        aria-label="Buscar jugador"
        value={input}
        onChange={(event) => setInput(event.target.value)}
        maxLength={100}
        placeholder="Buscar por nickname, nombre o email"
        className={clsx(adminFieldClass, "pl-8")}
      />
    </div>
  );
};
