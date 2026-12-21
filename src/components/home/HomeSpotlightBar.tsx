import { IoCalendarOutline } from "react-icons/io5";
import { SixLinkCard } from "@/components/ui/six/SixLinkCard";

type Spotlight = {
  href: string;
  title: string;
  description: string;
  image?: string | null;
  badge?: string;
};

interface Props {
  product: Spotlight | null;
  // Último evento; si no hay, la página pasa aquí la última noticia.
  second: Spotlight | null;
}

// Destacados del hero: dos tarjetas traslúcidas sobre la portada con lo que
// queremos resaltar. En escritorio van arriba a la derecha, lado a lado si caben, y en
// móvil se deslizan de lado.
export const HomeSpotlightBar = ({ product, second }: Props) => {
  const items = [
    product,
    second ?? {
      href: "/eventos",
      title: "Calendario de eventos",
      description: "Fechas y sedes del circuito de Souls In Xtinction.",
    },
  ].filter((item): item is Spotlight => Boolean(item));

  return (
    <nav
      aria-label="Destacados"
      className="font-display lg:absolute lg:right-12 lg:top-6 lg:z-10 lg:w-[380px] xl:w-auto"
    >
      <ul className="flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pt-4 [scrollbar-width:none] sm:px-6 lg:flex-col lg:overflow-visible lg:p-0 xl:flex-row [&::-webkit-scrollbar]:hidden">
        {items.map((item, index) => (
          <li
            key={item.href}
            className="w-[86%] shrink-0 snap-start motion-safe:animate-six-drop sm:w-[400px] lg:w-full xl:w-[360px]"
            style={{ animationDelay: `${0.5 + index * 0.1}s` }}
          >
            <SixLinkCard
              href={item.href}
              title={item.title}
              description={item.description}
              image={item.image}
              badge={item.badge}
              icon={<IoCalendarOutline />}
              tone="glass"
            />
          </li>
        ))}
      </ul>
    </nav>
  );
};
