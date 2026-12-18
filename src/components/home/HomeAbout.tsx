import Image from "next/image";
import { IoBookOutline } from "react-icons/io5";
import { SixButton } from "@/components/ui/six/SixButton";

const facts = [
  {
    title: "Pagas con almas",
    text: "Ganas 1 alma por turno. Con ellas pagas el coste de cada carta que juegas.",
  },
  {
    title: "Atacas o defiendes",
    text: "En cada turno un jugador ataca y el otro bloquea. Al terminar, los roles se intercambian.",
  },
  {
    title: "Ganas sin piedad",
    text: "Vence quien deja al rival sin vidas, o sin cartas para robar.",
  },
];

// Cartas de muestra que ya viven en /public/home.
const cards = [
  { src: "/home/ME4-025-5419.webp", className: "-rotate-[9deg] translate-y-4" },
  { src: "/home/ME3-025-9620.webp", className: "z-10 -translate-y-2" },
  { src: "/home/ME2-025-6851.webp", className: "rotate-[9deg] translate-y-4" },
];

export const HomeAbout = () => (
  <section className="grid items-center gap-10 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:gap-16">
    <div>
      <h2 className="text-[clamp(2.5rem,6vw,4.5rem)] font-extrabold leading-[0.95] tracking-[-0.05em]">
        Un juego de cartas hecho en Colombia
      </h2>
      <p className="mt-5 max-w-xl text-lg leading-relaxed text-six-mut">
        Souls In Xtinction es un juego de cartas coleccionables para dos
        jugadores. Armas un mazo con unidades, conjuros y habilidades, y lo
        enfrentas al de tu rival en partidas de estrategia.
      </p>

      <dl className="mt-8 grid gap-5 sm:grid-cols-3">
        {facts.map((fact) => (
          <div key={fact.title} className="border-t-2 border-six-ink pt-3">
            <dt className="text-lg font-extrabold leading-tight tracking-[-0.03em]">
              {fact.title}
            </dt>
            <dd className="mt-1.5 text-sm leading-relaxed text-six-mut">
              {fact.text}
            </dd>
          </div>
        ))}
      </dl>

      <SixButton
        href="/como-jugar"
        title="Aprende a jugar Souls In Xtinction"
        variant="soft"
        icon={<IoBookOutline />}
        className="mt-8"
      >
        Ver la guía completa
      </SixButton>
    </div>

    <div
      aria-hidden="true"
      className="relative mx-auto flex w-full max-w-md items-center justify-center py-6"
    >
      {cards.map((card) => (
        <Image
          key={card.src}
          src={card.src}
          alt=""
          width={300}
          height={420}
          sizes="(min-width: 1024px) 180px, 30vw"
          className={`-mx-5 h-auto w-[38%] rounded-xl shadow-six-pop transition-transform duration-300 hover:-translate-y-3 ${card.className}`}
        />
      ))}
    </div>
  </section>
);
