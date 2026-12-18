import Image from "next/image";
import Link from "next/link";
import clsx from "clsx";
import type { ReactNode } from "react";
import { SixTag } from "@/components/ui/six/SixTag";

interface Props {
  title: string;
  tag?: string;
  description?: string;
  children: ReactNode;
  // Formularios de dos columnas (registro) necesitan más ancho.
  wide?: boolean;
}

const fanCards = [
  { src: "/home/ME2-025-6851.webp", className: "-rotate-12 translate-y-6" },
  { src: "/home/ME4-025-5419.webp", className: "z-10 -translate-y-2" },
  { src: "/home/ME3-025-9620.webp", className: "rotate-12 translate-y-6" },
];

// Marco común de las pantallas de acceso: panel de marca con el título
// y el formulario al lado. En móvil no se divide la pantalla: el degradado
// ocupa todo el fondo y el formulario va encima.
export const AuthShell = ({
  title,
  tag,
  description,
  children,
  wide = false,
}: Props) => (
  <div className="relative isolate grid min-h-[100dvh] grid-rows-[auto_1fr] overflow-hidden bg-six-pulse font-display text-six-ink lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:grid-rows-1 lg:bg-six-paper lg:bg-none">
    <aside className="relative flex flex-col gap-8 px-5 pb-2 pt-6 text-white sm:px-10 lg:isolate lg:min-h-screen lg:justify-between lg:overflow-hidden lg:bg-six-pulse lg:p-14">
      <span
        aria-hidden="true"
        className="absolute -left-24 top-1/3 -z-10 h-72 w-72 rounded-full bg-six-pink/50 blur-3xl motion-safe:animate-six-blob"
      />
      <Image
        src="/global/RuedaSouls.svg"
        alt=""
        aria-hidden="true"
        width={520}
        height={520}
        className="pointer-events-none absolute -right-32 -top-24 -z-10 w-[420px] opacity-25 motion-safe:animate-six-turn"
      />

      <Link
        href="/"
        title="Ir al inicio"
        className="flex w-fit items-center gap-3 rounded-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
      >
        <Image
          src="/global/RuedaSouls.svg"
          alt=""
          aria-hidden="true"
          width={44}
          height={44}
          className="h-11 w-11"
        />
        <span className="text-xl font-extrabold tracking-[-0.04em]">
          Souls In Xtinction
        </span>
      </Link>

      <div>
        {tag ? <SixTag>{tag}</SixTag> : null}
        <h1 className="mt-4 text-[clamp(2.5rem,7vw,5rem)] font-extrabold leading-[0.9] tracking-[-0.06em] motion-safe:animate-six-wipe">
          {title}
        </h1>
        {description ? (
          <p className="mt-4 max-w-md text-base leading-snug text-white/85 lg:text-lg">
            {description}
          </p>
        ) : null}
      </div>

      <div aria-hidden="true" className="hidden justify-center lg:flex">
        {fanCards.map((card) => (
          <Image
            key={card.src}
            src={card.src}
            alt=""
            width={300}
            height={430}
            sizes="170px"
            className={clsx(
              "-mx-5 h-auto w-[170px] rounded-xl shadow-six-pop",
              card.className,
            )}
          />
        ))}
      </div>
    </aside>

    <main className="flex items-start justify-center px-4 pb-10 pt-6 sm:px-8 lg:items-center lg:py-10">
      <div
        className={clsx(
          "w-full rounded-[2rem] bg-six-surface p-6 shadow-six-pop sm:p-9 lg:shadow-six-soft",
          wide ? "max-w-2xl" : "max-w-md",
        )}
      >
        {children}
      </div>
    </main>
  </div>
);
