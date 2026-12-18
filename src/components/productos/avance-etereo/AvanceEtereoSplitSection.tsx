import { AvanceEtereoAscendidaStack } from "@/components/productos/avance-etereo/AvanceEtereoAscendidaStack";

export function AvanceEtereoSplitSection() {
  return (
    <section className="mx-3 my-4 overflow-hidden rounded-[2rem] sm:mx-6 lg:mx-8 bg-[#081018] py-16 md:py-20">
      <div className="mx-auto grid w-full max-w-6xl grid-cols-1 items-center gap-10 px-6 text-center lg:grid-cols-[0.9fr_1.1fr] lg:px-10 lg:text-left">
        <AvanceEtereoAscendidaStack />

        <div className="space-y-4">
          <p className="inline-block -rotate-1 rounded-md bg-[#7BE7DE] px-2.5 py-1 font-label text-xs text-[#081018]">
            Rareza Ascendida
          </p>
          <h2 className="text-3xl font-extrabold leading-none tracking-[-0.04em] text-white sm:text-5xl">
            Skjold Antimagia
          </h2>
          <p className="text-sm leading-relaxed text-slate-200 sm:text-base">
            Llega <b>Skjold Antimagia</b> en su <b>rareza Ascendida</b>: una
            defensa capaz de aparecer en el instante más crítico y convertir una
            derrota segura en una nueva oportunidad para vencer.
          </p>
        </div>
      </div>
    </section>
  );
}
