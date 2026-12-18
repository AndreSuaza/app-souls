import Image from "next/image";
import { IoGameControllerOutline, IoSchoolOutline } from "react-icons/io5";
import { SixButton } from "@/components/ui/six/SixButton";

const SIMULATOR_URL = "https://simulador.soulsinxtinction.com";

const features = [
  "Carga los mazos que armaste en la web",
  "Crea una sala y comparte el código",
  "Entra como espectador a una partida",
];

export const HomeSimulator = () => (
  <section className="relative isolate overflow-hidden rounded-[2rem] bg-six-pulse text-white lg:rounded-[3rem]">
    <span
      aria-hidden="true"
      className="absolute -bottom-[30%] -left-[8%] -z-10 h-[46vmin] w-[46vmin] rounded-full bg-six-night opacity-70 blur-[60px] motion-safe:animate-six-blob"
    />

    <div className="grid items-center gap-8 px-5 pt-10 sm:px-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:gap-10 lg:px-14 lg:py-14">
      <div>
        <h2 className="text-[clamp(2.5rem,6vw,4.5rem)] font-extrabold leading-[0.95] tracking-[-0.05em]">
          Juega en línea desde el navegador
        </h2>
        <p className="mt-4 max-w-xl text-lg leading-relaxed text-white/90">
          El simulador trae la mesa completa: almas, combate y conjuros. Si
          estás empezando, el tutorial te enseña a jugar lección por lección.
        </p>
        <ul className="mt-6 flex flex-col gap-2">
          {features.map((feature) => (
            <li
              key={feature}
              className="flex items-center gap-3 text-base font-semibold"
            >
              <span
                aria-hidden="true"
                className="h-2.5 w-2.5 shrink-0 rounded-full bg-six-yel"
              />
              {feature}
            </li>
          ))}
        </ul>
        <div className="mt-8 flex flex-wrap gap-2.5">
          <SixButton
            href={SIMULATOR_URL}
            external
            title="Abrir el simulador"
            icon={<IoGameControllerOutline />}
          >
            Abrir el simulador
          </SixButton>
          <SixButton
            href={`${SIMULATOR_URL}/tutorial`}
            external
            title="Ver el tutorial del simulador"
            variant="dark"
            icon={<IoSchoolOutline />}
          >
            Ver el tutorial
          </SixButton>
        </div>
      </div>

      {/* Capturas reales del simulador: el tutorial detrás y la mesa al frente. */}
      <div className="relative mx-auto h-[340px] w-full max-w-xl sm:h-[420px] lg:h-[480px]">
        <Image
          src="/home/simulador-tutorial.webp"
          alt="Tutorial del simulador con sus seis lecciones"
          title="Tutorial del simulador"
          width={1400}
          height={898}
          sizes="(min-width: 1024px) 480px, 80vw"
          className="absolute left-0 top-6 w-[82%] rotate-[-4deg] rounded-2xl shadow-six-pop ring-1 ring-white/20 lg:top-10"
        />
        <Image
          src="/home/simulador-mesa.webp"
          alt="Mesa de juego del simulador durante un combate"
          title="Mesa de juego del simulador"
          width={924}
          height={1335}
          sizes="(min-width: 1024px) 260px, 45vw"
          className="absolute bottom-0 right-0 w-[46%] rotate-[5deg] rounded-t-2xl shadow-six-pop ring-1 ring-white/20 transition-transform duration-500 hover:rotate-[2deg] lg:bottom-[-3.5rem]"
        />
      </div>
    </div>
  </section>
);
