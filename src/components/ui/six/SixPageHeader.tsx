import clsx from "clsx";
import type { ReactNode } from "react";
import { SixTag } from "@/components/ui/six/SixTag";

interface Props {
  title: string;
  tag?: string;
  description?: string;
  // Botones o enlaces que acompañan al título.
  children?: ReactNode;
  // Para páginas cuyo contenido ocupa todo el ancho (biblioteca de cartas).
  wide?: boolean;
}

// Encabezado de las páginas internas: solo el título grande sobre el fondo
// de la página, sin bloque de color. Contiene el h1 de la página.
export const SixPageHeader = ({
  title,
  tag,
  description,
  children,
  wide = false,
}: Props) => (
  <header
    className={clsx(
      "w-full px-4 pb-2 pt-8 font-display sm:px-6 lg:pt-12",
      !wide && "mx-auto max-w-7xl lg:px-8",
    )}
  >
    {tag ? (
      <SixTag
        tone="pink"
        className="motion-safe:animate-six-pop motion-safe:[animation-delay:.35s]"
      >
        {tag}
      </SixTag>
    ) : null}
    <h1 className="mt-2 text-[clamp(2.75rem,9vw,6.5rem)] font-extrabold leading-[0.95] tracking-[-0.06em] motion-safe:animate-six-wipe">
      {title}
    </h1>
    {description ? (
      <p className="mt-4 max-w-xl text-base text-six-mut motion-safe:animate-six-up motion-safe:[animation-delay:.3s] md:text-lg">
        {description}
      </p>
    ) : null}
    {children ? (
      <div className="mt-6 flex flex-wrap items-center gap-2.5 motion-safe:animate-six-up motion-safe:[animation-delay:.4s]">
        {children}
      </div>
    ) : null}
  </header>
);
