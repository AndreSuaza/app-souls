import Link from "next/link";
import { IoLocationOutline } from "react-icons/io5";
import { FallbackImage } from "@/components/ui/image/FallbackImage";
import { SixSectionHeading } from "@/components/ui/six/SixSectionHeading";
import type { PublicEventListItem } from "@/interfaces/events.interface";
import { eventImageFallbacks } from "@/models/media-fallbacks.models";

interface Props {
  events: PublicEventListItem[];
}

// Las fechas se pintan en el servidor: se fija la zona para que no dependan de la del VPS.
const dayFormatter = new Intl.DateTimeFormat("es-CO", {
  day: "2-digit",
  timeZone: "America/Bogota",
});
const monthFormatter = new Intl.DateTimeFormat("es-CO", {
  month: "short",
  timeZone: "America/Bogota",
});

export const HomeEvents = ({ events }: Props) => {
  if (events.length === 0) return null;

  return (
    <section>
      <SixSectionHeading
        title="Próximos eventos"
        linkLabel="Ver todos los eventos"
        linkHref="/eventos"
      />
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-5">
        {events.map((event) => {
          const date = new Date(event.startsAt);

          return (
            <li key={event.id}>
              <Link
                href={`/eventos/${event.slug}`}
                title={`Ver evento ${event.title}`}
                className="group flex h-full flex-col overflow-hidden rounded-3xl bg-six-surface shadow-six-soft transition duration-200 hover:-translate-y-1.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-six-vio"
              >
                <span className="relative block aspect-[16/10] w-full overflow-hidden">
                  <FallbackImage
                    src={event.cardImage}
                    fallbackSrc={eventImageFallbacks.cards}
                    alt={event.title}
                    title={event.title}
                    fill
                    sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                    className="object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <span className="absolute left-3 top-3 grid h-16 w-16 -rotate-3 place-items-center rounded-2xl bg-six-yel text-six-night shadow-six-btn">
                    <span className="text-center">
                      <span className="block text-2xl font-extrabold leading-none tracking-tight">
                        {dayFormatter.format(date)}
                      </span>
                      <span className="block font-label text-[11px] leading-tight">
                        {monthFormatter.format(date).replace(".", "")}
                      </span>
                    </span>
                  </span>
                  {event.badgeLabel ? (
                    <span className="absolute right-3 top-3 rounded-md bg-six-pink px-2 py-1 font-label text-[11px] leading-none text-white">
                      {event.badgeLabel}
                    </span>
                  ) : null}
                </span>
                <span className="flex flex-1 flex-col p-4">
                  <span className="block text-2xl font-extrabold leading-tight tracking-[-0.03em]">
                    {event.title}
                  </span>
                  {event.subtitle ? (
                    <span className="mt-1 line-clamp-2 text-base text-six-mut">
                      {event.subtitle}
                    </span>
                  ) : null}
                  {event.storeCity ? (
                    <span className="mt-auto flex items-center gap-1.5 pt-3 font-label text-xs text-six-mut">
                      <IoLocationOutline aria-hidden="true" />
                      {event.storeCity}
                    </span>
                  ) : null}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
};
