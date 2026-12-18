"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Image from "next/image";
import { SixButton } from "@/components/ui/six/SixButton";
import { SixPageHeader } from "@/components/ui/six/SixPageHeader";
import {
  FiBookOpen,
  FiCircle,
  FiClock,
  FiFileText,
  FiHeart,
  FiLayers,
  FiRefreshCw,
  FiRepeat,
  FiShield,
  FiStar,
  FiZap,
} from "react-icons/fi";

const MANUALS = [
  { href: "/manuales/manual-basico-six.pdf", label: "Manual básico" },
  { href: "/manuales/manual-avanzado-six.pdf", label: "Manual avanzado" },
];

const SECTIONS = [
  { id: "mazos", label: "Mazos", number: "01", icon: FiLayers },
  { id: "inicio", label: "Inicio", number: "02", icon: FiStar },
  { id: "fases", label: "Fases", number: "03", icon: FiClock },
  { id: "accion", label: "Acción", number: "04", icon: FiZap },
  { id: "combate", label: "Combate", number: "05", icon: FiShield },
  { id: "conjuros", label: "Conjuros", number: "06", icon: FiBookOpen },
  { id: "resumen", label: "Resumen", number: "↺", icon: FiRefreshCw },
] as const;

const surface = "bg-six-surface shadow-six-soft";
const interactiveSurface = `${surface} border border-transparent transition duration-300 hover:-translate-y-1 hover:shadow-six-pop`;

const easeOutCubic = (value: number) => 1 - Math.pow(1 - value, 3);

const Badge = ({
  children,
  tone = "purple",
}: {
  children: ReactNode;
  tone?: "purple" | "blue" | "gold";
}) => {
  const tones = {
    purple: "bg-six-vio text-white",
    blue: "bg-sky-500 text-white",
    gold: "bg-six-yel text-six-night",
  };

  return (
    <span
      className={`inline-flex rounded-md px-2 py-1 font-label text-[11px] leading-none ${tones[tone]}`}
    >
      {children}
    </span>
  );
};

// Número de cada paso sobre la línea central de la guía.
const StepNode = ({
  number,
  tone = "gold",
}: {
  number: string;
  tone?: "gold" | "purple";
}) => (
  <div
    className={`relative z-10 flex h-24 w-24 shrink-0 items-center justify-center rounded-full text-5xl font-extrabold tracking-[-0.05em] shadow-six-btn ${
      tone === "gold" ? "bg-six-yel text-six-night" : "bg-six-pink text-white"
    }`}
  >
    {number}
  </div>
);

const SectionHeading = ({
  eyebrow,
  title,
  align = "left",
}: {
  eyebrow: string;
  title: string;
  align?: "left" | "right" | "center";
}) => (
  <div
    className={
      align === "right"
        ? "text-left md:text-right"
        : align === "center"
          ? "text-center"
          : "text-left"
    }
  >
    <Badge tone={eyebrow === "Místico" ? "blue" : "gold"}>{eyebrow}</Badge>
    <h2 className="mt-4 font-extrabold tracking-[-0.04em] text-4xl leading-none text-six-ink sm:text-5xl">
      {title}
    </h2>
  </div>
);

export const HowToPlayGuide = () => {
  const [activeSection, setActiveSection] = useState("mazos");
  const scrollAnimationFrameRef = useRef<number | null>(null);

  useEffect(() => {
    const elements = SECTIONS.map(({ id }) =>
      document.getElementById(id),
    ).filter(Boolean) as HTMLElement[];

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (visible?.target.id) setActiveSection(visible.target.id);
      },
      { rootMargin: "-18% 0px -62% 0px", threshold: [0.05, 0.2, 0.45] },
    );

    elements.forEach((element) => observer.observe(element));
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    return () => {
      if (scrollAnimationFrameRef.current === null) return;
      window.cancelAnimationFrame(scrollAnimationFrameRef.current);
    };
  }, []);

  const scrollToSection = (id: string) => {
    const target = document.getElementById(id);
    if (!target) return;

    if (scrollAnimationFrameRef.current !== null) {
      window.cancelAnimationFrame(scrollAnimationFrameRef.current);
    }

    const startTop = window.scrollY;
    const targetTop = target.getBoundingClientRect().top + startTop - 112;
    const distance = targetTop - startTop;
    const duration = Math.min(900, Math.max(420, Math.abs(distance) * 0.45));
    const startedAt = window.performance.now();

    const animateScroll = (timestamp: number) => {
      const progress = Math.min((timestamp - startedAt) / duration, 1);
      window.scrollTo(0, startTop + distance * easeOutCubic(progress));

      if (progress < 1) {
        scrollAnimationFrameRef.current =
          window.requestAnimationFrame(animateScroll);
        return;
      }

      scrollAnimationFrameRef.current = null;
      window.history.replaceState(null, "", `#${id}`);
    };

    scrollAnimationFrameRef.current =
      window.requestAnimationFrame(animateScroll);
  };

  return (
    <div className="relative isolate w-full min-w-0 max-w-full overflow-x-clip bg-six-paper font-display text-six-ink">
      <div className="flex w-full min-w-0 items-stretch">
        <aside className="hidden w-64 shrink-0 self-stretch lg:block">
          <div className="sticky top-[82px] flex max-h-[calc(100vh-82px)] flex-col overflow-y-auto px-7 py-10">
            <nav
              className="relative flex flex-col"
              aria-label="Secciones de la guía"
            >
              <div className="absolute bottom-6 left-[7px] top-2 w-px bg-gradient-to-b from-six-vio via-six-ink/20 to-transparent" />
              {SECTIONS.map(({ id, label }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => scrollToSection(id)}
                  aria-current={activeSection === id ? "location" : undefined}
                  className="group relative flex min-h-16 w-full cursor-pointer items-start gap-5 text-left outline-none"
                >
                  <span
                    className={`relative z-10 mt-1 h-3.5 w-3.5 shrink-0 rounded-full border-2 transition group-hover:scale-125 group-focus-visible:ring-2 group-focus-visible:ring-six-vio group-focus-visible:ring-offset-2 group-focus-visible:ring-offset-six-paper ${
                      activeSection === id
                        ? "border-six-vio bg-six-vio shadow-[0_0_18px_rgba(168,85,247,0.45)]"
                        : "border-six-ink/10 bg-six-ink/5 group-hover:border-six-vio"
                    }`}
                  />
                  <span
                    className={`pt-0.5 font-label text-xs transition ${
                      activeSection === id
                        ? "text-six-vio dark:text-six-pink"
                        : "text-six-mut group-hover:text-six-mag"
                    }`}
                  >
                    {label}
                  </span>
                </button>
              ))}
            </nav>
          </div>
        </aside>

        <main className="min-w-0 flex-1">
          <SixPageHeader
            title="Aprende a jugar"
            tag="Guía rápida"
            description="Mazos, fases del turno, combate y conjuros: lo esencial para tu primera partida."
          >
            {MANUALS.map((manual, index) => (
              <SixButton
                key={manual.href}
                href={manual.href}
                external
                title={`Abrir ${manual.label} en PDF`}
                variant={index === 0 ? "primary" : "dark"}
                icon={<FiFileText />}
              >
                {manual.label}
              </SixButton>
            ))}
          </SixPageHeader>

          <div className="relative mx-auto w-full max-w-6xl px-5 py-24 sm:px-8 lg:px-12">
            <div className="absolute bottom-40 left-1/2 top-32 z-0 hidden w-px -translate-x-1/2 bg-gradient-to-b from-six-pink/35 via-six-vio/25 to-transparent md:block" />

            <section
              id="mazos"
              className="relative z-10 scroll-mt-28 pb-28 md:grid md:grid-cols-[minmax(0,1fr)_96px_minmax(0,1fr)] md:items-center md:gap-8"
            >
              <div className="order-2 mt-7 md:order-1 md:mt-0">
                <SectionHeading
                  eyebrow="Preparación"
                  title="Configura tus Mazos"
                  align="right"
                />
                <p className="mt-5 text-sm leading-7 text-six-mut md:text-right">
                  Cada jugador construye tres mazos separados antes de comenzar.
                  Además, cada jugador tiene una{" "}
                  <Badge tone="gold">Ficha de Ataque</Badge> que define su rol
                  en cada turno.
                </p>
              </div>

              <div className="order-1 flex w-full justify-center pt-10 md:order-2 md:pt-0">
                <StepNode number="01" />
              </div>

              <div className="order-3 mt-7 grid gap-3 md:mt-0">
                {[
                  {
                    title: "Mazo Principal",
                    value: "40",
                    text: "Contiene todas tus unidades, conjuros y habilidades del juego.",
                    image: "/howtoplay/mazo-principal.webp",
                    tone: "text-six-mag dark:text-six-yel",
                  },
                  {
                    title: "Mazo de Almas",
                    value: "6",
                    text: "Tu recurso de juego. Ganas 1 alma por turno para pagar el coste de tus cartas.",
                    image: "/howtoplay/mazo-mana.webp",
                    tone: "text-sky-700 dark:text-sky-200",
                  },
                  {
                    title: "Mazo de Limbo",
                    value: "0–6",
                    text: "Cartas especiales opcionales. Puedes incluir de 0 a 6.",
                    image: "/howtoplay/mazo-limbo.webp",
                    tone: "text-six-vio dark:text-six-pink",
                  },
                ].map((deck) => (
                  <article
                    key={deck.title}
                    className={`${interactiveSurface} group grid grid-cols-[82px_1fr] overflow-hidden rounded-2xl`}
                  >
                    <div className="relative min-h-28 bg-white">
                      <Image
                        src={deck.image}
                        alt={deck.title}
                        fill
                        sizes="82px"
                        className="object-contain p-2 transition duration-500 group-hover:scale-105"
                      />
                    </div>
                    <div className="p-4">
                      <div className="flex items-center justify-between gap-3">
                        <h3 className="font-bold text-six-ink">{deck.title}</h3>
                        <span
                          className={`font-extrabold tracking-[-0.04em] text-2xl ${deck.tone}`}
                        >
                          {deck.value}
                        </span>
                      </div>
                      <p className="mt-2 text-xs leading-5 text-six-mut">
                        {deck.text}
                      </p>
                    </div>
                  </article>
                ))}
              </div>
            </section>

            <section
              id="inicio"
              className="relative z-10 scroll-mt-28 pb-28 md:grid md:grid-cols-[minmax(0,1fr)_96px_minmax(0,1fr)] md:items-center md:gap-8"
            >
              <div
                className={`${surface} order-3 mt-7 overflow-hidden rounded-2xl p-5 md:order-1 md:mt-0`}
              >
                <div className="relative mx-auto h-56 max-w-sm rounded-xl bg-white">
                  <Image
                    src="/howtoplay/ficha-ataque.webp"
                    alt="Ficha de Ataque de Souls In Xtinction"
                    fill
                    sizes="360px"
                    className="object-contain"
                  />
                </div>
                <div className="mt-4 grid grid-cols-2 gap-3">
                  <div className="rounded-xl border border-six-ink/10 bg-six-ink/5 p-3 text-center">
                    <strong className="font-extrabold tracking-[-0.04em] text-3xl text-six-mag dark:text-six-yel">
                      6
                    </strong>
                    <span className="block text-xs text-six-mut">
                      Cartas iniciales
                    </span>
                  </div>
                  <div className="rounded-xl border border-six-ink/10 bg-six-ink/5 p-3 text-center">
                    <strong className="font-extrabold tracking-[-0.04em] text-3xl text-red-700 dark:text-red-200">
                      6
                    </strong>
                    <span className="block text-xs text-six-mut">Vidas</span>
                  </div>
                </div>
              </div>

              <div className="order-1 flex w-full justify-center pt-10 md:order-2 md:pt-0">
                <StepNode number="02" tone="purple" />
              </div>

              <div className="order-2 mt-7 md:order-3 md:mt-0">
                <SectionHeading
                  eyebrow="Comienzo"
                  title="El Primer Despertar"
                />
                <div className="mt-6 space-y-4">
                  {[
                    {
                      title: "Dado o Moneda",
                      text: (
                        <>
                          El ganador elige quién empieza con el rol de{" "}
                          <Badge>Atacante</Badge>. Ese jugador inicia la
                          partida.
                        </>
                      ),
                    },
                    {
                      title: "Mano Inicial",
                      text: (
                        <>
                          Cada jugador roba{" "}
                          <strong className="text-six-mag dark:text-six-yel">
                            6 cartas
                          </strong>{" "}
                          de su mazo principal.
                        </>
                      ),
                    },
                    {
                      title: "Mulligan",
                      text: (
                        <>
                          Si no te gusta tu mano, puedes devolver las cartas que
                          quieras al mazo y volver a robar la misma cantidad.
                          Solo se puede hacer{" "}
                          <strong className="text-sky-700 dark:text-sky-200">
                            una vez por partida
                          </strong>
                          , al inicio.
                        </>
                      ),
                    },
                  ].map((item, index) => (
                    <article
                      key={item.title}
                      className="rounded-2xl border-l-4 border-six-vio bg-six-surface p-4 shadow-six-soft"
                    >
                      <div className="flex items-center gap-3">
                        <span className="font-extrabold tracking-[-0.04em] text-xl text-six-vio dark:text-six-pink">
                          {index + 1}
                        </span>
                        <h3 className="font-bold text-six-ink">{item.title}</h3>
                      </div>
                      <p className="mt-2 text-sm leading-6 text-six-mut">
                        {item.text}
                      </p>
                    </article>
                  ))}
                </div>
              </div>
            </section>

            <section id="fases" className="relative z-10 scroll-mt-28 pb-28">
              <div className="mx-auto flex justify-center">
                <StepNode number="03" />
              </div>
              <div className="mt-8 text-center">
                <h2 className="font-extrabold tracking-[-0.04em] text-5xl text-six-ink">
                  Fases del Turno
                </h2>
                <p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-six-mut">
                  Cada turno tiene 4 fases que se ejecutan siempre en este
                  orden:
                </p>
              </div>

              <div className="relative mt-10 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
                {[
                  {
                    title: "Fase de Almas",
                    text: "Ambos jugadores enderezan sus almas. Luego, cada jugador toma 1 alma de su mazo de almas y la coloca en la zona de almas como disponible.",
                    icon: FiStar,
                    tone: "text-sky-700 border-sky-400/35 dark:text-sky-200",
                  },
                  {
                    title: "Fase de Robo",
                    text: "Cada jugador roba 1 carta de su mazo principal. Se activan los efectos de fase de robo si los hay.",
                    icon: FiBookOpen,
                    tone: "text-six-mag dark:text-six-yel border-six-pink/35",
                  },
                  {
                    title: "Fase de Acción",
                    text: "La fase principal del juego. El Atacante inicia. Los jugadores se turnan haciendo acciones. Cuando los dos pasan seguido → termina la fase.",
                    icon: FiZap,
                    tone: "text-six-vio dark:text-six-pink border-six-vio/40",
                  },
                  {
                    title: "Fase Final",
                    text: "Se activan efectos de fin de turno. Los jugadores intercambian el rol Atacante ↔ Defensor y el turno termina.",
                    icon: FiRepeat,
                    tone: "text-teal-700 border-teal-400/35 dark:text-teal-200",
                  },
                ].map((phase, index) => {
                  const Icon = phase.icon;
                  return (
                    <article
                      key={phase.title}
                      className={`${interactiveSurface} ${phase.tone} rounded-2xl border-t-4 p-5 text-center`}
                    >
                      <Icon className="mx-auto h-7 w-7" />
                      <span className="mt-4 block font-label text-[11px] opacity-80">
                        Fase {index + 1}
                      </span>
                      <h3 className="mt-2 font-bold text-six-ink">
                        {phase.title}
                      </h3>
                      <p className="mt-3 text-xs leading-5 text-six-mut">
                        {phase.text}
                      </p>
                    </article>
                  );
                })}
              </div>

              <div
                className={`${surface} relative mt-5 min-h-48 overflow-hidden rounded-2xl !bg-white`}
              >
                <Image
                  src="/howtoplay/fase-mana-1.webp"
                  alt="Funcionamiento de la zona de almas"
                  fill
                  sizes="(min-width: 1024px) 800px, 100vw"
                  className="object-contain p-5"
                />
              </div>
            </section>

            <section
              id="accion"
              className="relative z-10 scroll-mt-28 pb-28 md:grid md:grid-cols-[minmax(0,1fr)_96px_minmax(0,1fr)] md:items-center md:gap-8"
            >
              <div className="order-2 mt-7 md:order-1 md:mt-0">
                <SectionHeading
                  eyebrow="Estrategia"
                  title="Despliegue Táctico"
                  align="right"
                />
                <p className="mt-5 text-sm leading-7 text-six-mut md:text-right">
                  Cuando un jugador hace una acción, le cede la prioridad al
                  oponente. Cuando no quiere actuar, <strong>pasa</strong>. Si
                  los dos pasan seguido → fin de la Fase de Acción.
                </p>
              </div>

              <div className="order-1 flex w-full justify-center pt-10 md:order-2 md:pt-0">
                <StepNode number="04" tone="purple" />
              </div>

              <div className="order-3 mt-7 space-y-4 md:mt-0">
                {[
                  {
                    title: "Jugar una Carta",
                    text: "Paga el coste de almas indicado en la carta. La carta entra en juego.",
                    icon: FiLayers,
                  },
                  {
                    title: "Atacar",
                    text: "Solo disponible para el Atacante. Se puede atacar una sola vez por turno.",
                    icon: FiZap,
                  },
                  {
                    title: "Activar un Efecto",
                    text: "Activa la habilidad de una carta que ya está en juego.",
                    icon: FiCircle,
                  },
                ].map((action) => {
                  const Icon = action.icon;
                  return (
                    <article
                      key={action.title}
                      className="flex gap-4 rounded-2xl border-l-4 border-six-grn bg-six-surface p-4 shadow-six-soft"
                    >
                      <Icon className="mt-1 h-5 w-5 shrink-0 text-six-grn" />
                      <div>
                        <h3 className="font-bold text-six-ink">
                          {action.title}
                        </h3>
                        <p className="mt-1 text-sm leading-6 text-six-mut">
                          {action.text}
                        </p>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>

            <section id="combate" className="relative z-10 scroll-mt-28 pb-28">
              <div className="mx-auto flex justify-center">
                <StepNode number="05" />
              </div>
              <article
                className={`${surface} mt-10 overflow-hidden rounded-[1.75rem] p-6 sm:p-8`}
              >
                <SectionHeading
                  eyebrow="Combate"
                  title="Resolución de Combate"
                  align="center"
                />
                <p className="mx-auto mt-5 max-w-2xl text-center text-sm leading-6 text-six-mut">
                  El Atacante elige atacar una vez por turno. El combate se
                  resuelve en 3 pasos:
                </p>

                <div className="mt-10 grid gap-8 xl:grid-cols-[1fr_1.1fr]">
                  <div className="space-y-6">
                    {[
                      {
                        title: "Declaración de Atacantes",
                        text: "El Atacante sube a la zona de combate una o varias unidades.",
                      },
                      {
                        title: "Declaración de Defensores",
                        text: "El Defensor coloca unidades al frente para bloquear. Una unidad bloqueadora por unidad atacante.",
                      },
                      {
                        title: "Juego Rápido",
                        text: "Primero el Atacante activa conjuros. Luego el Defensor activa conjuros. (Se pueden activar varios al mismo tiempo)",
                      },
                    ].map((step, index) => (
                      <div key={step.title}>
                        <div className="flex items-center gap-4">
                          <span className="font-extrabold tracking-[-0.04em] text-3xl text-six-vio/70 dark:text-six-pink/70">
                            Paso {index + 1}
                          </span>
                          <span className="h-px flex-1 bg-six-ink/10" />
                        </div>
                        <h3 className="mt-3 text-lg font-bold text-six-mag dark:text-six-yel">
                          {step.title}
                        </h3>
                        <p className="mt-2 text-sm leading-6 text-six-mut">
                          {step.text}
                        </p>
                      </div>
                    ))}
                  </div>

                  <div className="grid gap-3">
                    {[
                      ["/howtoplay/ataque.webp", "Declaración de ataque"],
                      ["/howtoplay/bloqueo.webp", "Declaración de bloqueos"],
                    ].map(([src, alt]) => (
                      <div
                        key={src}
                        className="relative min-h-64 overflow-hidden rounded-xl bg-white"
                      >
                        <Image
                          src={src}
                          alt={alt}
                          fill
                          sizes="(min-width: 1280px) 440px, (min-width: 640px) 70vw, 100vw"
                          className="object-contain"
                        />
                      </div>
                    ))}
                  </div>
                </div>

                <div className="mt-8 border-t border-six-ink/10 pt-7">
                  <div className="mb-5 flex items-center gap-3">
                    <FiHeart className="h-6 w-6 text-red-300" />
                    <h3 className="text-xl font-bold text-six-mag dark:text-six-yel">
                      Daño y Vidas
                    </h3>
                  </div>
                  <div className="grid gap-x-10 gap-y-4 md:grid-cols-2">
                    {[
                      "Cada jugador empieza con 6 vidas.",
                      "Si una unidad atacante no fue bloqueada, el defensor pierde vidas igual a la fuerza de esa unidad.",
                      "El primero en quitarle todas las vidas al oponente gana la partida.",
                      "Si un jugador debe robar cartas y no le quedan en el mazo, pierde la partida.",
                    ].map((item) => (
                      <div key={item} className="flex gap-3">
                        <FiCircle className="mt-2 h-2 w-2 shrink-0 fill-six-yel text-six-yel" />
                        <p className="text-sm leading-6 text-six-mut">{item}</p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="mt-6 rounded-2xl bg-six-yel p-5 text-sm font-semibold leading-6 text-six-night">
                  El orden de ataque va de la unidad más a la izquierda del
                  Atacante hacia la derecha, enfrentándose en orden hasta la
                  última unidad.
                </div>
              </article>
            </section>

            <section
              id="conjuros"
              className="relative z-10 scroll-mt-28 pb-28 md:grid md:grid-cols-[minmax(0,1fr)_96px_minmax(0,1fr)] md:items-center md:gap-8"
            >
              <div
                className={`${surface} order-3 mt-7 overflow-hidden rounded-2xl p-4 md:order-1 md:mt-0`}
              >
                <div className="relative min-h-80 rounded-xl bg-white">
                  <Image
                    src="/howtoplay/conjuro.webp"
                    alt="Carta de conjuro de Souls In Xtinction"
                    fill
                    sizes="420px"
                    className="object-contain"
                  />
                </div>
              </div>

              <div className="order-1 flex w-full justify-center pt-10 md:order-2 md:pt-0">
                <StepNode number="06" tone="purple" />
              </div>

              <div className="order-2 mt-7 md:order-3 md:mt-0">
                <SectionHeading
                  eyebrow="Místico"
                  title="El Poder de los Conjuros"
                />
                <p className="mt-5 text-sm leading-7 text-six-mut">
                  Los conjuros son cartas especiales que puedes jugar de dos
                  maneras distintas:
                </p>

                <div className="mt-5 space-y-4">
                  <article className={`${interactiveSurface} rounded-2xl p-5`}>
                    <div className="flex items-center justify-between gap-3">
                      <h3 className="font-bold text-six-ink">
                        Como Acción Normal
                      </h3>
                      <Badge tone="gold">Gasta acción</Badge>
                    </div>
                    <p className="mt-3 text-sm leading-6 text-six-mut">
                      Lo juegas en tu turno pagando su coste de almas. Se
                      consume tu acción del turno. Al resolverse, el conjuro va
                      al cementerio.
                    </p>
                  </article>
                  <article
                    className={`${interactiveSurface} rounded-2xl border-sky-400/35 p-5`}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <h3 className="font-bold text-sky-800 dark:text-sky-100">
                        En Respuesta
                      </h3>
                      <Badge tone="blue">No gasta acción</Badge>
                    </div>
                    <p className="mt-3 text-sm leading-6 text-six-mut">
                      Se juega en reacción a un efecto o conjuro del oponente.
                      No gasta tu acción — puedes usarlo incluso si ya pasaste
                      ese turno. Al resolverse, va al cementerio.
                    </p>
                  </article>
                </div>

                <div className="mt-4 rounded-2xl bg-sky-500 p-4 text-sm font-semibold leading-6 text-white">
                  Los conjuros en respuesta son tu herramienta de reacción más
                  poderosa: permiten contestar al oponente sin costo de acción.
                </div>
              </div>
            </section>

            <section
              id="resumen"
              className="relative z-10 scroll-mt-28 pb-20 pt-8"
            >
              <div className="mx-auto max-w-3xl overflow-hidden rounded-[1.75rem] bg-six-surface shadow-six-pop ring-2 ring-six-pink">
                <div className="flex items-center justify-between gap-4 border-b border-six-ink/10 px-6 py-5">
                  <div className="flex items-center gap-3">
                    <FiRefreshCw className="h-7 w-7 text-six-mag dark:text-six-yel" />
                    <h2 className="font-extrabold tracking-[-0.04em] text-3xl text-six-ink">
                      Resumen del Turno
                    </h2>
                  </div>
                  <Badge tone="gold">Guía rápida</Badge>
                </div>

                {[
                  {
                    number: "1",
                    title: "Almas",
                    text: "Endereza tus almas → toma 1 nueva alma y ponla disponible.",
                    icon: FiStar,
                  },
                  {
                    number: "2",
                    title: "Robo",
                    text: "Roba 1 carta. Se activan efectos de fase de robo.",
                    icon: FiBookOpen,
                  },
                  {
                    number: "3",
                    title: "Acción",
                    text: "El Atacante inicia. Jugar cartas, atacar (1 vez), activar efectos. Cuando ambos pasan → fin.",
                    icon: FiZap,
                  },
                  {
                    number: "4",
                    title: "Final",
                    text: "Efectos de fin de turno. Intercambiar roles Atk ↔ Def. Fin del turno.",
                    icon: FiRepeat,
                  },
                ].map((row, index) => {
                  const Icon = row.icon;
                  return (
                    <div
                      key={row.title}
                      className={`grid grid-cols-[74px_1fr] ${
                        index > 0 ? "border-t border-six-ink/10" : ""
                      } ${index % 2 === 0 ? "" : "bg-six-ink/5"}`}
                    >
                      <div className="flex flex-col items-center justify-center border-r border-six-ink/10 px-3 py-5 text-six-mag dark:text-six-yel">
                        <span className="font-extrabold tracking-[-0.04em] text-2xl">
                          {row.number}
                        </span>
                        <Icon className="h-4 w-4" />
                      </div>
                      <div className="p-5">
                        <h3 className="font-bold text-six-ink">{row.title}</h3>
                        <p className="mt-1 text-sm leading-6 text-six-mut">
                          {row.text}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>

          <section className="px-5 pb-24 text-center">
            <h2 className="text-6xl font-extrabold tracking-[-0.05em] text-six-ink md:text-7xl">
              ¡A jugar!
            </h2>
            <p className="mt-3 text-lg text-six-mut">
              Que el alma más fuerte gane.
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <SixButton
                href="/laboratorio"
                title="Armar un mazo en el laboratorio"
                icon={<FiLayers />}
              >
                Arma tu mazo
              </SixButton>
              {MANUALS.map((manual) => (
                <SixButton
                  key={manual.href}
                  href={manual.href}
                  external
                  title={`Abrir ${manual.label} en PDF`}
                  variant="soft"
                  icon={<FiFileText />}
                >
                  {manual.label}
                </SixButton>
              ))}
            </div>
          </section>
        </main>
      </div>
    </div>
  );
};
