import Image from "next/image";
import { IoArrowBack, IoSearch } from "react-icons/io5";
import { SixButton } from "@/components/ui/six/SixButton";
import { SixTag } from "@/components/ui/six/SixTag";

export const PageNotFound = () => {
  return (
    <div className="bg-six-paper px-3 py-6 font-display sm:px-6 lg:px-8">
      <section className="relative isolate mx-auto flex min-h-[520px] w-full max-w-[1400px] flex-col justify-center overflow-hidden rounded-[2rem] bg-six-pulse px-6 py-14 text-white sm:px-12">
        <span
          aria-hidden="true"
          className="absolute -left-20 bottom-0 -z-10 h-72 w-72 rounded-full bg-six-pink/50 blur-3xl motion-safe:animate-six-blob"
        />
        <Image
          src="/global/RuedaSouls.svg"
          alt=""
          aria-hidden="true"
          width={620}
          height={620}
          className="pointer-events-none absolute -right-28 top-1/2 -z-10 w-[420px] -translate-y-1/2 opacity-25 motion-safe:animate-six-turn sm:w-[620px]"
        />

        <SixTag className="self-start">Error 404</SixTag>
        <h1 className="mt-5 max-w-3xl text-[clamp(2.75rem,9vw,6.5rem)] font-extrabold leading-[0.88] tracking-[-0.06em] motion-safe:animate-six-wipe">
          Esta página se extinguió
        </h1>
        <p className="mt-5 max-w-xl text-lg leading-snug text-white/85">
          El enlace no existe o cambió de lugar. Vuelve al inicio o busca la
          carta que necesitabas en la biblioteca.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <SixButton href="/" title="Volver al inicio" icon={<IoArrowBack />}>
            Volver al inicio
          </SixButton>
          <SixButton
            href="/cartas"
            title="Ir a la biblioteca de cartas"
            variant="dark"
            icon={<IoSearch />}
          >
            Buscar cartas
          </SixButton>
        </div>
      </section>
    </div>
  );
};
