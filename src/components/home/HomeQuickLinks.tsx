import Link from "next/link";
import {
  IoBookOutline,
  IoCalendarOutline,
  IoLayersOutline,
  IoStorefrontOutline,
} from "react-icons/io5";

const quickLinks = [
  {
    name: "Cartas",
    detail: "Busca y filtra la biblioteca",
    href: "/cartas",
    Icon: IoLayersOutline,
    className: "bg-six-vio text-white",
  },
  {
    name: "Aprende a jugar",
    detail: "La guía rápida",
    href: "/como-jugar",
    Icon: IoBookOutline,
    className: "bg-six-pink text-white",
  },
  {
    name: "Centros de Experiencia",
    detail: "Dónde comprar y jugar",
    href: "/tiendas",
    Icon: IoStorefrontOutline,
    className: "bg-six-grn text-six-night",
  },
  {
    name: "Eventos",
    detail: "Torneos y calendario",
    href: "/eventos",
    Icon: IoCalendarOutline,
    className: "bg-six-yel text-six-night",
  },
];

export const HomeQuickLinks = () => (
  <nav aria-label="Accesos rápidos">
    <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
      {quickLinks.map(({ name, detail, href, Icon, className }) => (
        <li key={name}>
          <Link
            href={href}
            title={`Ir a ${name}`}
            className={`flex h-full min-h-[132px] flex-col justify-between rounded-2xl p-4 transition duration-200 ease-[cubic-bezier(.3,1.4,.5,1)] hover:-translate-y-1.5 hover:-rotate-1 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-six-ink md:p-5 ${className}`}
          >
            <Icon aria-hidden="true" className="h-6 w-6" />
            <span>
              <span className="block text-2xl font-extrabold leading-none tracking-[-0.04em] md:text-3xl">
                {name}
              </span>
              <span className="mt-1.5 block text-sm opacity-85">{detail}</span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  </nav>
);
