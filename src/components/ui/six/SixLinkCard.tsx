import Image from "next/image";
import Link from "next/link";
import clsx from "clsx";
import type { ReactNode } from "react";

interface Props {
  href: string;
  title: string;
  description?: string;
  // Miniatura de la izquierda; sin imagen se pinta el icono.
  image?: string | null;
  icon?: ReactNode;
  // Etiqueta corta junto al título, como "Nuevo".
  badge?: string;
  // glass va sobre imágenes o degradados; soft, sobre el fondo de la página.
  tone?: "glass" | "soft" | "whatsapp";
  external?: boolean;
  className?: string;
}

const toneClassName = {
  glass: "bg-white/15 text-white backdrop-blur-md hover:bg-white/25",
  soft: "bg-six-ink/[0.07] text-six-ink hover:bg-six-ink/[0.12]",
  // Verde propio de WhatsApp: las redes conservan su identidad.
  whatsapp: "bg-[#25d366]/20 text-six-ink hover:bg-[#25d366]/30",
};

const thumbClassName = {
  glass: "bg-white/20 text-white",
  soft: "bg-six-vio text-white",
  whatsapp: "bg-[#25d366] text-white",
};

// Tarjeta pequeña que funciona como botón: miniatura, título y una línea de
// apoyo. Sirve para los accesos destacados del inicio y de productos.
export const SixLinkCard = ({
  href,
  title,
  description,
  image,
  icon,
  badge,
  tone = "soft",
  external = false,
  className,
}: Props) => (
  <Link
    href={href}
    title={title}
    target={external ? "_blank" : undefined}
    rel={external ? "noopener noreferrer" : undefined}
    className={clsx(
      "group flex min-w-0 items-center gap-3.5 rounded-xl p-1.5 pr-5 font-display transition duration-200 hover:-translate-y-0.5",
      "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-six-vio",
      toneClassName[tone],
      className,
    )}
  >
    <span
      className={clsx(
        "relative grid h-[72px] w-[72px] shrink-0 place-items-center overflow-hidden rounded-lg text-3xl",
        thumbClassName[tone],
      )}
    >
      {image ? (
        <Image
          src={image}
          alt=""
          fill
          sizes="72px"
          className="object-cover transition-transform duration-300 group-hover:scale-110"
        />
      ) : (
        <span aria-hidden="true">{icon}</span>
      )}
    </span>
    <span className="min-w-0">
      <span className="flex items-center gap-2">
        <span className="truncate text-lg font-extrabold leading-tight tracking-tight">
          {title}
        </span>
        {badge ? (
          <span className="shrink-0 -rotate-2 rounded bg-six-pink px-1.5 py-0.5 font-label text-[10px] leading-none text-white">
            {badge}
          </span>
        ) : null}
      </span>
      {description ? (
        <span className="mt-1 line-clamp-2 block text-sm leading-snug opacity-75">
          {description}
        </span>
      ) : null}
    </span>
  </Link>
);
