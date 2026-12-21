import clsx from "clsx";
import type { ReactNode } from "react";

interface Props {
  children: ReactNode;
  tone?: "yellow" | "pink";
  className?: string;
}

// Etiqueta tipo franja de carta: el color arranca sólido a la izquierda y se
// desvanece hacia la derecha. El espacio extra de la derecha deja el texto
// sobre la parte sólida.
export const SixTag = ({ children, tone = "yellow", className }: Props) => (
  <span
    className={clsx(
      "inline-block -rotate-2 rounded-l-md bg-gradient-to-r py-1 pl-2 pr-7 font-label text-[11px] leading-none text-six-night",
      tone === "yellow"
        ? "from-six-yel from-[65%] to-six-yel/0"
        : "from-[#ffc3dc] from-[65%] to-[#ffc3dc]/0",
      className,
    )}
  >
    {children}
  </span>
);
