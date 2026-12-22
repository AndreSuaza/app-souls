"use client";

import type { ReactNode } from "react";
import clsx from "clsx";
import { IoSearchOutline } from "react-icons/io5";
import { adminFieldClass } from "@/components/admin/ui/admin-styles";

type Props = {
  query: string;
  totalCount: number;
  onChange: (value: string) => void;
  action?: ReactNode;
  // Filtros que comparten la barra con el buscador.
  children?: ReactNode;
};

export const AdminTournamentsSearch = ({
  query,
  totalCount,
  onChange,
  action,
  children,
}: Props) => {
  return (
    <>
      <div className="relative min-w-[12rem] flex-1">
        <IoSearchOutline className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-six-mut" />
        <input
          value={query}
          type="search"
          aria-label="Buscar torneo por nombre"
          onChange={(event) => onChange(event.target.value)}
          placeholder="Buscar por nombre"
          className={clsx(adminFieldClass, "pl-8")}
        />
      </div>
      {children}
      <p className="ml-auto whitespace-nowrap px-1 text-xs tabular-nums text-six-mut">
        {totalCount} torneo{totalCount === 1 ? "" : "s"}
      </p>
      {action}
    </>
  );
};
