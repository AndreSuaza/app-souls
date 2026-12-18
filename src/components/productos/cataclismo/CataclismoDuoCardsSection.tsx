import Image from "next/image";
import { TiltCard } from "@/components/ui/tilt/TiltCard";
import { toAssetUrl } from "@/utils/asset-path";

export function CataclismoDuoCardsSection() {
  return (
    <section className="mx-3 my-4 overflow-hidden rounded-[2rem] sm:mx-6 lg:mx-8 bg-[#1f0a12]/70 py-16 backdrop-blur-sm md:py-20">
      <div className="mx-auto flex w-full max-w-6xl flex-col items-center gap-10 px-6 text-center lg:px-10">
        <div className="space-y-4">
          <h2 className="text-3xl font-extrabold leading-none tracking-[-0.04em] text-white sm:text-5xl">
            Arte que trasciende el juego
          </h2>
          <p className="text-sm leading-relaxed text-slate-200 sm:text-base">
            Por primera vez, llegan cartas secretas firmadas por el ilustrador Doroh. Estas piezas no solo destacan por su poder en el juego, sino por su valor artístico y exclusividad. Cada firma convierte la carta en una reliquia dentro del universo de Souls In Xtinction.
          </p>
        </div>

        <div className="grid w-full max-w-4xl grid-cols-1 gap-6 sm:grid-cols-2">
          <div className="flex justify-center">
            <TiltCard className="w-full max-w-[300px]">
              <Image
                src={toAssetUrl("/cards/CAT-091-4685.webp")}
                alt="Carta Cataclismo 091"
                title="Carta Cataclismo 091"
                width={360}
                height={520}
                className="h-auto w-full rounded-2xl object-cover shadow-2xl"
              />
            </TiltCard>
          </div>
          <div className="flex justify-center">
            <TiltCard className="w-full max-w-[300px]">
              <Image
                src={toAssetUrl("/cards/CAT-092-1158.webp")}
                alt="Carta Cataclismo 092"
                title="Carta Cataclismo 092"
                width={360}
                height={520}
                className="h-auto w-full rounded-2xl object-cover shadow-2xl"
              />
            </TiltCard>
          </div>
        </div>
      </div>
    </section>
  );
}
