import { Routes, type Route } from "@/models/routes.models";
import Image from "next/image";
import Link from "next/link";
import { FaFacebookF, FaInstagram, FaTiktok, FaWhatsapp } from "react-icons/fa";
import { ThemeModeToggle } from "@/components/ui/theme/ThemeModeToggle";

// Aplana una sección con submenú para listarla en el pie.
const flattenRoutes = (names: string[]): Route[] =>
  Routes.filter((route) => names.includes(route.name)).flatMap((route) =>
    route.menu?.length ? route.menu : [route],
  );

// Jugadores no está en el menú principal, pero se conserva aquí para que el ranking siga a un clic.
const footerColumns: { title: string; links: Route[] }[] = [
  {
    title: "Juega",
    links: flattenRoutes(["Juega"]),
  },
  {
    title: "Comunidad",
    links: [
      ...flattenRoutes(["Comunidad"]),
      { path: "/jugadores", name: "Jugadores" },
    ],
  },
  {
    title: "Explora",
    links: flattenRoutes(["Noticias", "Productos", "Cartas"]),
  },
];

const socialLinks = [
  {
    name: "Instagram",
    href: "https://www.instagram.com/soulsinxtinction",
    Icon: FaInstagram,
    brandClassName: "bg-[linear-gradient(45deg,#f9ce34,#ee2a7b_50%,#6228d7)]",
  },
  {
    name: "TikTok",
    href: "https://www.tiktok.com/@soulsinxtinction",
    Icon: FaTiktok,
    brandClassName: "bg-black ring-1 ring-white/25",
  },
  {
    name: "Facebook",
    href: "https://www.facebook.com/soulsinxtinction",
    Icon: FaFacebookF,
    brandClassName: "bg-[#1877f2]",
  },
  {
    name: "WhatsApp",
    href: "https://wa.me/573180726340",
    Icon: FaWhatsapp,
    brandClassName: "bg-[#25d366]",
  },
];

export const Footer = () => {
  return (
    <footer className="site-footer relative overflow-hidden bg-six-night font-display text-white">
      <Image
        src="/global/RuedaSouls.svg"
        alt=""
        aria-hidden="true"
        width={520}
        height={520}
        className="pointer-events-none absolute -bottom-40 -right-32 h-[520px] w-[520px] opacity-[0.07] motion-safe:animate-six-turn"
      />

      <div className="relative mx-auto w-full max-w-7xl px-6 pb-10 pt-16">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12 lg:gap-12">
          <div className="space-y-6 md:col-span-4">
            <Link
              href="/"
              title="Ir al inicio"
              className="inline-flex items-center gap-4"
            >
              <Image
                src="/global/RuedaSouls.svg"
                alt="Logo Souls In Xtinction"
                title="Souls In Xtinction"
                width={64}
                height={64}
                className="h-16 w-16 shrink-0"
              />
              <div>
                <h2 className="text-3xl font-extrabold leading-none tracking-[-0.04em]">
                  Souls In Xtinction
                </h2>
                <p className="mt-1.5 font-label text-xs text-six-yel">
                  Trading Card Game
                </p>
              </div>
            </Link>
            <p className="max-w-md text-sm leading-relaxed text-white/70">
              Para más información, consultas o colaboraciones, no dudes en
              escribirnos. Nuestro equipo de soporte está listo para asistirte
              en el campo de batalla.
            </p>
            <ThemeModeToggle />
          </div>

          {footerColumns.map((column) => (
            <nav
              key={column.title}
              aria-label={column.title}
              className="md:col-span-2"
            >
              <h3 className="mb-4 font-label text-xs text-six-yel">
                {column.title}
              </h3>
              <ul className="space-y-2.5">
                {column.links.map((link) =>
                  link.path ? (
                    <li key={link.name}>
                      <Link
                        href={link.path}
                        title={`Ir a ${link.name}`}
                        target={link.external ? "_blank" : undefined}
                        rel={link.external ? "noopener noreferrer" : undefined}
                        className="inline-block text-base font-semibold tracking-tight text-white/85 transition hover:translate-x-1 hover:text-white"
                      >
                        {link.name}
                      </Link>
                    </li>
                  ) : null,
                )}
              </ul>
            </nav>
          ))}

          <div className="md:col-span-2">
            <h3 className="mb-4 font-label text-xs text-six-yel">Síguenos</h3>
            <ul className="flex flex-wrap gap-2.5">
              {socialLinks.map(({ name, href, Icon, brandClassName }) => (
                <li key={name}>
                  <Link
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    title={name}
                    aria-label={name}
                    className={`grid h-12 w-12 place-items-center rounded-full text-lg text-white transition duration-200 hover:-translate-y-1 ${brandClassName}`}
                  >
                    <Icon aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-4 border-t border-white/15 pt-6 md:flex-row md:items-end md:justify-between">
          <p className="max-w-2xl text-xs leading-relaxed text-white/50">
            La reproducción de imágenes, textos y datos de este sitio web está
            prohibida sin autorización. Es importante tener en cuenta que las
            imágenes aquí mostradas pueden no reflejar fielmente el producto
            final, dado que este aún se encuentra en fase de desarrollo.
          </p>
          <span className="shrink-0 font-label text-xs text-white/60">
            © {new Date().getFullYear()} Souls In Xtinction
          </span>
        </div>
      </div>
    </footer>
  );
};
