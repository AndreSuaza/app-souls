import Image from "next/image";
import type { ReactNode } from "react";
import { IoBookOutline, IoSparklesOutline } from "react-icons/io5";
import { SixLinkCard } from "@/components/ui/six/SixLinkCard";
import { SixTag } from "@/components/ui/six/SixTag";
import { homeHero } from "@/models/home-hero.models";

interface Props {
  // Producto más reciente; si la consulta falla se usa el de la portada.
  latestProduct?: { name: string; url: string; image?: string | null } | null;
  // Tarjetas destacadas que van arriba, dentro de la portada.
  children?: ReactNode;
}

const headlineLines = ["Tu alma", "entra en", "juego."];

export const HomeHero = ({ latestProduct, children }: Props) => {
  const productName = latestProduct?.name ?? homeHero.productName;
  const productHref = latestProduct
    ? `/productos/${latestProduct.url}`
    : homeHero.productHref;

  return (
    <section className="relative isolate flex min-h-[max(640px,calc(100svh-68px))] flex-col overflow-hidden bg-six-pulse text-white lg:min-h-[min(900px,calc(100svh-64px))]">
      {/* Fondo: arte de la expansión teñido por el degradado y manchas en movimiento.
        El degradado se repite aquí porque la mezcla de la imagen necesita su fondo en la misma capa. */}
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 overflow-hidden bg-six-pulse"
      >
        <Image
          src={homeHero.image}
          alt=""
          fill
          priority
          sizes="100vw"
          className="object-cover object-[72%_center] opacity-90 mix-blend-luminosity [mask-image:linear-gradient(180deg,#000_30%,transparent_78%)] motion-safe:animate-six-kenburns lg:object-right lg:[mask-image:linear-gradient(90deg,transparent_22%,#000_64%)]"
        />
        <span className="absolute -bottom-[22%] -left-[10%] h-[44vmin] w-[44vmin] rounded-full bg-six-night opacity-75 blur-[50px] motion-safe:animate-six-blob" />
        <span className="absolute -top-[16%] left-[34%] h-[30vmin] w-[30vmin] rounded-full bg-six-night opacity-75 blur-[50px] motion-safe:animate-six-blob motion-safe:[animation-direction:reverse] motion-safe:[animation-duration:29s]" />
      </div>

      <span
        aria-hidden="true"
        className="absolute bottom-10 left-[17px] hidden origin-bottom-left -rotate-90 whitespace-nowrap font-label text-[11px] text-white/70 lg:block"
      >
        Souls In Xtinction · TCG colombiano
      </span>

      {children}

      <div className="mt-auto px-4 pb-8 pt-10 sm:px-6 lg:px-12 lg:pb-12">
        <SixTag
          tone="pink"
          className="motion-safe:animate-six-pop motion-safe:[animation-delay:.75s]"
        >
          TCG colombiano de estrategia
        </SixTag>

        <h1 className="mt-3 text-[clamp(3.6rem,17vw,5.5rem)] font-extrabold leading-[0.88] tracking-[-0.06em] lg:text-[clamp(6rem,10.5vw,9.75rem)]">
          <span className="sr-only">Souls In Xtinction TCG: </span>
          {headlineLines.map((line, index) => (
            // Cada línea sube desde detrás de su propia máscara.
            <span
              key={line}
              className="-mb-[0.14em] block overflow-hidden pb-[0.14em]"
            >
              <span
                className="block motion-safe:animate-six-rise"
                style={{ animationDelay: `${index * 0.1}s` }}
              >
                {line}
              </span>
            </span>
          ))}
        </h1>

        <div className="mt-6 grid max-w-2xl gap-2.5 sm:grid-cols-2">
          <SixLinkCard
            href={productHref}
            title="Último producto"
            description={productName}
            image={latestProduct?.image}
            icon={<IoSparklesOutline />}
            tone="glass"
            className="motion-safe:animate-six-up motion-safe:[animation-delay:.55s]"
          />
          <SixLinkCard
            href="/como-jugar"
            title="Aprende a jugar"
            description="La guía rápida para tu primera partida."
            icon={<IoBookOutline />}
            tone="glass"
            className="motion-safe:animate-six-up motion-safe:[animation-delay:.65s]"
          />
        </div>
      </div>
    </section>
  );
};
