import clsx from "clsx";
import type { ReactNode } from "react";

interface Props {
  children: ReactNode;
  tone?: "yellow" | "pink";
  className?: string;
}

// Etiqueta tipo sticker: ligeramente girada, en tipografía monoespaciada.
export const SixTag = ({ children, tone = "yellow", className }: Props) => (
  <span
    className={clsx(
      "inline-block -rotate-2 rounded-md px-2 py-1 font-label text-[11px] leading-none text-six-night",
      tone === "yellow" ? "bg-six-yel" : "bg-[#ffc3dc]",
      className,
    )}
  >
    {children}
  </span>
);
