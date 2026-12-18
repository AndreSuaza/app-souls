import Link from "next/link";
import {
  IoChevronForwardOutline,
  IoDocumentTextOutline,
  IoFlashOutline,
  IoLocationOutline,
  IoTimeOutline,
} from "react-icons/io5";
import type {
  EventStoreSummary,
  PublicEventDetail,
  PublicEventListItem,
} from "@/interfaces/events.interface";
import { MarkdownContent } from "@/components/ui/markdown/MarkdownContent";
import { EventDetailTimelineNav } from "./EventDetailTimelineNav";
import { EventStoresScrollButton } from "./EventStoresScrollButton";
import { eventImageFallbacks } from "@/models/media-fallbacks.models";
import { FallbackImage } from "@/components/ui/image/FallbackImage";
import { Map } from "@/components/map/Map";

type Props = {
  event: PublicEventDetail;
  recommended: PublicEventListItem[];
};

type EventDateParts = {
  day: string;
  month: string;
  monthShort: string;
  weekday: string;
  year: string;
  time: string;
  fullDate: string;
};

const getDate = (value?: string | null) => {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
};

const formatTime = (date: Date) =>
  new Intl.DateTimeFormat("es-CO", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(date);

const formatEventDateParts = (value: string): EventDateParts => {
  const date = getDate(value);

  if (!date) {
    return {
      day: "--",
      month: "Fecha por confirmar",
      monthShort: "---",
      weekday: "Por confirmar",
      year: "",
      time: "--:--",
      fullDate: "Fecha por confirmar",
    };
  }

  return {
    day: new Intl.DateTimeFormat("es-CO", { day: "2-digit" }).format(date),
    month: new Intl.DateTimeFormat("es-CO", { month: "long" })
      .format(date)
      .toUpperCase(),
    monthShort: new Intl.DateTimeFormat("es-CO", { month: "short" })
      .format(date)
      .replace(".", "")
      .toUpperCase(),
    weekday: new Intl.DateTimeFormat("es-CO", { weekday: "long" })
      .format(date)
      .toUpperCase(),
    year: new Intl.DateTimeFormat("es-CO", { year: "numeric" }).format(date),
    time: formatTime(date),
    fullDate: new Intl.DateTimeFormat("es-CO", {
      day: "2-digit",
      month: "long",
      year: "numeric",
    }).format(date),
  };
};

const formatEventRange = (startsAt: string, endsAt?: string | null) => {
  const start = getDate(startsAt);
  const end = getDate(endsAt);

  if (!start) return "Fecha por confirmar";

  if (!end)
    return `${formatEventDateParts(startsAt).fullDate} - ${formatTime(start)}`;

  const sameDay =
    start.getFullYear() === end.getFullYear() &&
    start.getMonth() === end.getMonth() &&
    start.getDate() === end.getDate();

  if (sameDay) {
    return `${formatEventDateParts(startsAt).fullDate} - ${formatTime(start)} a ${formatTime(end)}`;
  }

  const endDate = new Intl.DateTimeFormat("es-CO", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  }).format(end);

  return `${formatEventDateParts(startsAt).fullDate} - ${endDate}`;
};

const EventBadge = ({ label }: { label?: string | null }) => {
  if (!label) return null;

  return (
    <span className="inline-flex w-fit items-center rounded-md border border-amber-400/70 bg-amber-100 px-3 py-1 text-[11px] font-label text-amber-700 shadow-six-soft dark:border-amber-300/60 dark:bg-amber-400/15 dark:text-amber-100">
      {label}
    </span>
  );
};

const RecommendedCard = ({
  item,
  compact = false,
}: {
  item: PublicEventListItem;
  compact?: boolean;
}) => {
  const itemDate = formatEventDateParts(item.startsAt);

  return (
    <Link
      href={`/eventos/${item.slug}`}
      className={`group block overflow-hidden rounded-2xl border border-six-ink/10 bg-six-surface shadow-six-soft transition hover:-translate-y-1 hover:border-six-vio hover:shadow-lg ${
        compact ? "min-w-[145px] snap-start" : ""
      }`}
    >
      <div className="relative aspect-[2/3] overflow-hidden">
        <FallbackImage
          src={item.cardImage}
          fallbackSrc={eventImageFallbacks.cards}
          alt={item.title}
          fill
          sizes={compact ? "150px" : "(min-width: 1024px) 260px, 50vw"}
          className="object-cover transition duration-500 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t to-transparent" />
        {item.badgeLabel && (
          <span className="absolute right-2 top-2 rounded-md border border-amber-300/70 bg-black/70 px-2 py-1 text-[11px] font-label text-amber-100">
            {item.badgeLabel}
          </span>
        )}
      </div>
      <div className="space-y-1 p-3">
        <p className="text-[11px] font-label text-six-mag">
          {itemDate.monthShort} {itemDate.day}
        </p>
        <h3
          className={`font-display font-extrabold leading-none tracking-[-0.04em] text-six-ink ${
            compact ? "text-xl" : "text-2xl"
          }`}
        >
          {item.title}
        </h3>
        {!compact && (
          <p className="line-clamp-2 text-xs leading-5 text-six-mut">
            {item.shortSummary}
          </p>
        )}
      </div>
    </Link>
  );
};

export const PublicEventDetailView = ({ event, recommended }: Props) => {
  const dateParts = formatEventDateParts(event.startsAt);
  const eventRange = formatEventRange(event.startsAt, event.endsAt);
  const eventStores = event.stores.length
    ? event.stores
    : event.store
      ? [event.store]
      : [];
  const singleStore = eventStores.length === 1 ? eventStores[0] : null;
  const hasMultipleStores = eventStores.length > 1;
  // Valida coordenadas para evitar inicializar Google Maps con datos invalidos.
  const hasValidCoordinates =
    singleStore !== null &&
    Number.isFinite(singleStore.lat) &&
    Number.isFinite(singleStore.lgn) &&
    Math.abs(singleStore.lat) <= 90 &&
    Math.abs(singleStore.lgn) <= 180;
  const showMobileSubtitle =
    !singleStore ||
    event.subtitle.trim().toLocaleLowerCase("es") !==
      singleStore.name.trim().toLocaleLowerCase("es");
  const timelineItems = [
    { href: "#fecha", label: "Fecha" },
    { href: "#detalles", label: "Detalles" },
    ...(singleStore ? [{ href: "#ubicacion", label: "Ubicación" }] : []),
    ...(hasMultipleStores
      ? [{ href: "#tiendas-asociadas-desktop", label: "Sedes" }]
      : []),
    ...(recommended.length > 0
      ? [{ href: "#proximos-eventos", label: "Otros eventos" }]
      : []),
  ];

  return (
    <div className="min-h-screen overflow-x-hidden bg-six-paper font-display text-six-ink">
      <section className="hidden px-6 pb-10 pt-10 lg:block">
        <div className="mx-auto max-w-7xl">
          <div className="relative h-[430px] overflow-hidden rounded-2xl border border-six-ink/10 bg-six-surface shadow-six-soft">
            <FallbackImage
              src={event.featuredImage}
              fallbackSrc={eventImageFallbacks.banners}
              alt={event.title}
              title={event.title}
              fill
              priority
              sizes="(min-width: 1024px) 1280px, 100vw"
              className="object-cover object-top transition duration-700 hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t to-transparent" />
            <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-8 p-8">
              <div className="max-w-3xl">
                <EventBadge label={event.badgeLabel} />
                <h1 className="mt-5 font-display font-extrabold text-7xl leading-[0.95] tracking-[-0.04em] text-white drop-shadow-xl xl:text-8xl">
                  {event.title}
                </h1>
                {singleStore && (
                  <Link
                    href={`/tiendas/${singleStore.slug}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-3 inline-flex text-lg font-semibold tracking-wide text-white/80 drop-shadow-md transition hover:text-amber-200"
                  >
                    {singleStore.name}
                  </Link>
                )}
                {hasMultipleStores && (
                  <EventStoresScrollButton
                    targetId="tiendas-asociadas-desktop"
                    className="mt-3 inline-flex text-lg font-semibold tracking-wide text-white/80 drop-shadow-md transition hover:text-amber-200"
                  >
                    Ver sedes del evento
                  </EventStoresScrollButton>
                )}
              </div>
              <Link
                href="/eventos"
                className="inline-flex h-11 shrink-0 items-center gap-2 rounded-full bg-white px-5 text-sm font-bold tracking-tight text-six-night shadow-six-soft transition hover:-translate-y-0.5 hover:bg-six-yel"
              >
                Ver calendario
                <IoChevronForwardOutline className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="px-4 pb-14 pt-10 lg:hidden">
        <div className="mx-auto max-w-md">
          <div className="mb-7 text-center">
            <EventBadge label={event.badgeLabel} />
            <h1 className="mt-5 font-display font-extrabold text-8xl leading-none tracking-[-0.04em] text-six-mag">
              {dateParts.day}
            </h1>
            <p className="font-display font-extrabold text-5xl leading-none tracking-[-0.04em] text-six-ink">
              {dateParts.month}
            </p>
            <p className="mt-3 text-xs font-label text-six-mut">
              {dateParts.weekday} - {dateParts.time}
            </p>
          </div>

          <div className="relative pl-8">
            <div className="absolute left-3 top-5 bottom-0 w-px bg-gradient-to-b from-six-vio via-six-vio to-transparent" />

            <div id="imagen" className="relative mb-10">
              <div className="absolute -left-8 top-5 flex h-6 w-6 items-center justify-center rounded-full border-4 border-six-ink/10 bg-six-vio shadow-[0_0_16px_rgba(168,85,247,0.55)] dark:border-[#0b0b0c]">
                <span className="h-2 w-2 rounded-full bg-six-surface" />
              </div>
              <div className="relative overflow-hidden rounded-2xl border border-six-ink/10 bg-six-surface shadow-six-soft">
                <div className="relative aspect-[2/3] overflow-hidden">
                  <FallbackImage
                    src={event.cardImage}
                    fallbackSrc={eventImageFallbacks.cards}
                    alt={event.title}
                    fill
                    priority
                    sizes="(max-width: 1024px) calc(100vw - 64px), 420px"
                    className="object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t via-transparent to-transparent" />
                  <div className="absolute inset-x-0 bottom-0 p-5">
                    <h2 className="font-display font-extrabold text-4xl leading-none tracking-[-0.04em] text-six-mag">
                      {event.title}
                    </h2>
                    {singleStore && (
                      <p className="mt-2 text-xs font-label text-amber-100">
                        {singleStore.name}
                      </p>
                    )}
                    {hasMultipleStores && (
                      <EventStoresScrollButton
                        targetId="tiendas-asociadas-mobile"
                        className="mt-2 text-left text-xs font-label text-amber-100 transition hover:text-amber-200"
                      >
                        Ver tiendas asociadas
                      </EventStoresScrollButton>
                    )}
                    {showMobileSubtitle && (
                      <p className="mt-1 text-sm text-white/80">
                        {event.subtitle}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </div>

            <MobileTimelineBlock icon={<IoTimeOutline />} label={eventRange}>
              <p className="text-lg leading-8 text-six-ink">
                {event.shortSummary}
              </p>
            </MobileTimelineBlock>

            <MobileTimelineBlock
              icon={<IoDocumentTextOutline />}
              label="Detalles"
            >
              <MarkdownContent
                content={event.content}
                className="text-sm leading-7 text-six-ink"
              />
            </MobileTimelineBlock>

            {singleStore && (
              <div id="ubicacion" className="scroll-mt-28">
                <MobileTimelineBlock
                  icon={<IoLocationOutline />}
                  label={singleStore.name}
                >
                  {hasValidCoordinates ? (
                    <Map
                      className="h-[280px] w-full rounded-2xl"
                      lat={singleStore.lat}
                      lgn={singleStore.lgn}
                      title={singleStore.name}
                    />
                  ) : (
                    <div className="flex h-[280px] items-center justify-center rounded-2xl border border-dashed border-six-ink/10 bg-six-paper text-sm text-six-mut">
                      Mapa no disponible.
                    </div>
                  )}
                </MobileTimelineBlock>
              </div>
            )}

            {hasMultipleStores && (
              <div id="tiendas-asociadas-mobile" className="scroll-mt-28">
                <MobileTimelineBlock
                  icon={<IoLocationOutline />}
                  label="Tiendas asociadas"
                >
                  <AssociatedStoresList stores={eventStores} compact />
                </MobileTimelineBlock>
              </div>
            )}
          </div>

          <Link
            href="/eventos"
            className="mt-3 inline-flex w-full items-center justify-center gap-3 rounded-full bg-six-yel px-5 py-3.5 text-sm font-bold tracking-tight text-six-night shadow-six-btn transition hover:-translate-y-0.5"
          >
            Ver calendario completo
            <IoFlashOutline className="h-4 w-4" />
          </Link>

          {recommended.length > 0 && (
            <section id="proximos-eventos" className="mt-14 scroll-mt-28">
              <div className="mb-5">
                <h2 className="font-display font-extrabold text-4xl italic leading-none tracking-[-0.04em] text-six-ink">
                  Otros eventos
                </h2>
              </div>
              <div className="-mx-4 flex snap-x gap-2 sm:gap-4 overflow-x-auto px-10 sm:px-4 pb-4">
                {recommended.map((item) => (
                  <RecommendedCard key={item.id} item={item} compact />
                ))}
              </div>
            </section>
          )}
        </div>
      </section>

      <main className="hidden px-6 pb-24 lg:block">
        <div className="mx-auto grid max-w-7xl grid-cols-[72px_minmax(0,1fr)] gap-10">
          <aside className="relative">
            <div className="sticky top-28 flex flex-col items-center">
              <div className="absolute top-2 bottom-10 w-px bg-gradient-to-b from-six-vio to-transparent" />
              <EventDetailTimelineNav items={timelineItems} />
            </div>
          </aside>

          <div className="space-y-20">
            <section
              id="fecha"
              className="grid scroll-mt-28 gap-8 xl:grid-cols-[300px_minmax(0,1fr)]"
            >
              <div className="border-l-4 border-amber-400 pl-6">
                <p className="font-display font-extrabold text-7xl leading-none tracking-[-0.04em] text-amber-600 dark:text-amber-200">
                  {dateParts.monthShort} {dateParts.day}
                </p>
                <p className="mt-2 text-xs font-label text-six-mut">
                  {dateParts.weekday} - {dateParts.time}
                </p>
                <p className="mt-1 text-xs font-label text-six-mag">
                  {dateParts.year}
                </p>
              </div>

              <div className="rounded-2xl border border-six-ink/10 bg-six-surface p-8 shadow-six-soft">
                <p className="text-xs font-label text-six-mag">
                  {eventRange}
                </p>
                <h2 className="mt-4 font-display font-extrabold text-5xl leading-none tracking-[-0.04em] text-six-ink">
                  {event.subtitle}
                </h2>
                <p className="mt-5 max-w-3xl text-base leading-8 text-six-mut">
                  {event.shortSummary}
                </p>
              </div>
            </section>

            <section
              id="detalles"
              className="scroll-mt-28 rounded-2xl border border-six-ink/10 bg-six-surface p-8 shadow-six-soft xl:px-28 xl:py-16"
            >
              <div className="mx-auto max-w-4xl">
                <div className="mb-8 border-b border-six-ink/10 pb-6">
                  <p className="text-xs font-label text-six-mag">
                    Detalles del evento
                  </p>
                  <h2 className="mt-3 font-display font-extrabold text-5xl leading-none tracking-[-0.04em] text-six-ink">
                    {event.badgeLabel ?? "Evento oficial"}
                  </h2>
                </div>
                <MarkdownContent
                  content={event.content}
                  className="text-base leading-8 text-six-ink md:text-lg"
                />
              </div>
            </section>

            {singleStore && (
              <section id="ubicacion" className="scroll-mt-28 space-y-4">
                <div>
                  <p className="text-xs font-label text-six-mag">
                    Ubicación del evento
                  </p>
                  <h2 className="mt-3 font-display font-extrabold text-5xl leading-none tracking-[-0.04em] text-six-ink">
                    {singleStore.name}
                  </h2>
                </div>
                <div className="overflow-hidden rounded-2xl border border-six-ink/10 bg-six-surface shadow-six-soft">
                  {hasValidCoordinates ? (
                    <Map
                      className="h-[320px] w-full"
                      lat={singleStore.lat}
                      lgn={singleStore.lgn}
                      title={singleStore.name}
                    />
                  ) : (
                    <div className="flex h-[320px] items-center justify-center border border-dashed border-six-ink/10 bg-six-paper text-sm text-six-mut">
                      Mapa no disponible.
                    </div>
                  )}
                </div>
              </section>
            )}

            {hasMultipleStores && (
              <section
                id="tiendas-asociadas-desktop"
                className="scroll-mt-28 space-y-4"
              >
                <div>
                  <p className="text-xs font-label text-six-mag">
                    Tiendas asociadas
                  </p>
                  <h2 className="mt-3 font-display font-extrabold text-5xl leading-none tracking-[-0.04em] text-six-ink">
                    Sedes del evento
                  </h2>
                </div>
                <AssociatedStoresList stores={eventStores} />
              </section>
            )}

            {recommended.length > 0 && (
              <section id="proximos-eventos" className="scroll-mt-28">
                <div className="mb-8 flex items-end justify-between gap-5">
                  <h2 className="font-display font-extrabold text-5xl leading-none tracking-[-0.04em] text-six-ink">
                    Próximos encuentros
                  </h2>
                  <Link
                    href="/eventos"
                    className="inline-flex items-center gap-2 text-xs font-label text-six-mag transition hover:text-amber-600 dark:hover:text-amber-200"
                  >
                    Ver calendario completo
                    <IoChevronForwardOutline className="h-4 w-4" />
                  </Link>
                </div>
                <div className="grid gap-5 xl:grid-cols-4">
                  {recommended.map((item) => (
                    <RecommendedCard key={item.id} item={item} />
                  ))}
                </div>
              </section>
            )}
          </div>
        </div>
      </main>
    </div>
  );
};

const AssociatedStoresList = ({
  stores,
  compact = false,
}: {
  stores: EventStoreSummary[];
  compact?: boolean;
}) => (
  <div className={compact ? "space-y-3" : "grid gap-4 md:grid-cols-2"}>
    {stores.map((store) => (
      <Link
        key={store.id}
        href={`/tiendas/${store.slug}`}
        target="_blank"
        rel="noopener noreferrer"
        className="group rounded-2xl border border-six-ink/10 bg-six-surface p-5 shadow-six-soft transition hover:-translate-y-0.5 hover:border-six-vio hover:shadow-lg"
      >
        <p className="font-display font-extrabold text-3xl leading-none tracking-[-0.04em] text-six-ink transition group-hover:text-six-mag">
          {store.name}
        </p>
        <p className="mt-3 text-sm leading-6 text-six-mut">
          {[store.city, store.address].filter(Boolean).join(" - ")}
        </p>
        <span className="mt-4 inline-flex text-xs font-label text-six-mag transition group-hover:text-amber-600 dark:group-hover:text-amber-200">
          Abrir tienda
        </span>
      </Link>
    ))}
  </div>
);

const MobileTimelineBlock = ({
  icon,
  label,
  children,
}: {
  icon: React.ReactNode;
  label: string;
  children: React.ReactNode;
}) => (
  <section className="relative mb-8">
    <div className="absolute -left-8 top-4 flex h-6 w-6 items-center justify-center rounded-full border-4 border-six-ink/10 bg-six-surface text-six-mag shadow-six-soft dark:border-[#0b0b0c]">
      <span className="h-2 w-2 rounded-full bg-six-vio" />
    </div>
    <div className="rounded-2xl border border-six-ink/10 bg-six-surface p-5 shadow-six-soft">
      <div className="mb-4 flex items-center gap-3 text-xs font-label text-six-mag">
        <span className="flex h-8 w-8 items-center justify-center rounded-md bg-six-vio/10 text-six-mag">
          {icon}
        </span>
        <span>{label}</span>
      </div>
      {children}
    </div>
  </section>
);
