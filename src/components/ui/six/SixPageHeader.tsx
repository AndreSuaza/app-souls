import clsx from "clsx";
import type { ReactNode } from "react";
import { SixTag } from "@/components/ui/six/SixTag";
import { SixTitleText } from "@/components/ui/six/SixTitleText";

interface Props {
  title: string;
  tag?: string;
  // Botones o enlaces que acompañan al título.
  children?: ReactNode;
  // Para páginas cuyo contenido ocupa todo el ancho (biblioteca de cartas).
  wide?: boolean;
}

// Encabezado de las páginas internas: el título grande con su primera palabra
// en color y la etiqueta pegada arriba a la derecha. Contiene el h1.
export const SixPageHeader = ({ title, tag, children, wide = false }: Props) => (
  <header
    className={clsx(
      "w-full px-4 pb-2 pt-12 font-display sm:px-6 lg:pt-14",
      !wide && "mx-auto max-w-7xl lg:px-8",
    )}
  >
    <h1 className="relative inline-block text-[clamp(2.75rem,9vw,6.5rem)] font-extrabold leading-[0.95] tracking-[-0.06em]">
      {/* La animación recorta su caja: va solo en el texto para no cortar la etiqueta. */}
      <span className="inline-block motion-safe:animate-six-wipe">
        <SixTitleText text={title} />
      </span>
      {tag ? (
        <SixTag
          tone="pink"
          className="absolute -top-7 left-0 whitespace-nowrap lg:left-auto lg:right-0 tracking-normal motion-safe:animate-six-pop motion-safe:[animation-delay:.35s] lg:-top-3 lg:translate-x-1/2"
        >
          {tag}
        </SixTag>
      ) : null}
    </h1>
    {children ? (
      <div className="mt-6 flex flex-wrap items-center gap-2.5 motion-safe:animate-six-up motion-safe:[animation-delay:.4s]">
        {children}
      </div>
    ) : null}
  </header>
);
