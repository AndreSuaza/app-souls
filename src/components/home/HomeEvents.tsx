import Link from "next/link";
import { IoCalendarOutline } from "react-icons/io5";
import { FallbackImage } from "@/components/ui/image/FallbackImage";
import { SixSectionHeading } from "@/components/ui/six/SixSectionHeading";
import type { PublicEventListItem } from "@/interfaces/events.interface";
import { eventImageFallbacks } from "@/models/media-fallbacks.models";

interface Props {
  events: PublicEventListItem[];
}

// Las fechas se pintan en el servidor: se fija la zona para que no dependan de la del VPS.
const dateFormatter = new Intl.DateTimeFormat("es-CO", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "America/Bogota",
});

// Mismas tarjetas tipo póster que la página de eventos.
export const HomeEvents = ({ events }: Props) => {
  if (events.length === 0) return null;

  return (
    <section>
      <SixSectionHeading
        title="Próximos eventos"
        linkLabel="Ver todos los eventos"
        linkHref="/eventos"
      />
      <ul className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
        {events.map((event) => (
          <li key={event.id}>
            <Link
              href={`/eventos/${event.slug}`}
              title={`Ver evento ${event.title}`}
              className="group relative block aspect-[2/3] overflow-hidden rounded-2xl bg-six-night shadow-six-soft transition duration-300 hover:-translate-y-1.5 hover:shadow-six-pop focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-six-vio"
            >
              <FallbackImage
                src={event.cardImage}
                fallbackSrc={eventImageFallbacks.cards}
                alt={event.title}
                title={event.title}
                fill
                sizes="(min-width: 1024px) 25vw, 50vw"
                className="object-cover transition duration-700 group-hover:scale-110"
              />
              <span className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent" />
              <span className="absolute inset-x-0 bottom-0 block p-3 sm:p-5">
                {event.badgeLabel ? (
                  <span className="mb-2 inline-block rounded border border-white/40 bg-black/60 px-2 py-1 font-label text-[11px] text-neutral-100 sm:mb-3">
                    {event.badgeLabel}
                  </span>
                ) : null}
                <span className="block text-xl font-extrabold leading-none tracking-[-0.04em] text-white sm:text-3xl">
                  {event.title}
                </span>
                {event.subtitle ? (
                  <span className="mt-2 hidden font-label text-xs text-white/80 sm:line-clamp-2">
                    {event.subtitle}
                  </span>
                ) : null}
                <span className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-white/15 px-2 py-1 font-label text-[11px] text-neutral-100 backdrop-blur sm:mt-3 sm:px-2.5 sm:py-1.5 sm:text-xs">
                  <IoCalendarOutline aria-hidden="true" />
                  {dateFormatter.format(new Date(event.startsAt))}
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
};
