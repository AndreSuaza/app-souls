import Image from "next/image";
import Link from "next/link";
import {
  IoArrowBack,
  IoCallOutline,
  IoLocationOutline,
  IoLogoWhatsapp,
  IoNavigateOutline,
} from "react-icons/io5";
import { StoreDetail, StorePendingTournament } from "@/interfaces";
import { SixButton } from "@/components/ui/six/SixButton";
import { SixTag } from "@/components/ui/six/SixTag";
import { StoreTournamentCard } from "./StoreTournamentCard";

interface Props {
  store: StoreDetail;
  tournaments: StorePendingTournament[];
}

export function StoreDetailInfo({ store, tournaments }: Props) {
  const phoneDigits = store.phone?.replace(/\D/g, "");
  const whatsappUrl = phoneDigits ? `https://wa.me/${phoneDigits}` : null;
  const directionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${store.lat},${store.lgn}`;

  return (
    <div className="flex h-full flex-col gap-8">
      <div>
        <Link
          href="/tiendas"
          title="Volver a Centros de Experiencia"
          className="mb-4 inline-flex items-center gap-2 font-label text-xs text-six-mut transition-colors hover:text-six-mag"
        >
          <IoArrowBack aria-hidden="true" />
          Todos los hobby centers
        </Link>

        <div className="relative isolate overflow-hidden rounded-2xl bg-six-pulse text-white shadow-six-pop">
          <Image
            src="/global/RuedaSouls.svg"
            alt=""
            aria-hidden="true"
            width={360}
            height={360}
            className="pointer-events-none absolute -right-20 -top-20 -z-10 h-[300px] w-[300px] opacity-20 brightness-0 motion-safe:animate-six-turn"
          />
          <span
            aria-hidden="true"
            className="absolute -bottom-24 -left-16 -z-10 h-56 w-56 rounded-full bg-six-night opacity-60 blur-[50px] motion-safe:animate-six-blob"
          />

          <div className="p-6 pb-7 md:p-8 md:pb-9">
            <SixTag tone="pink">Centro de Experiencia oficial</SixTag>
            <h1 className="mt-3 text-[clamp(2.25rem,5vw,4rem)] font-extrabold leading-[0.98] tracking-[-0.05em] motion-safe:animate-six-wipe">
              {store.name}
            </h1>
            <p className="mt-3 inline-flex rounded-full bg-six-night/35 px-3 py-1 font-label text-xs">
              {store.city}, {store.country}
            </p>
          </div>

          {/* Datos de contacto en una franja propia para que no compitan con el nombre. */}
          <dl className="grid gap-px bg-white/15 sm:grid-cols-2">
            <div className="flex items-start gap-3 bg-six-night/30 px-6 py-4 md:px-8">
              <IoLocationOutline
                aria-hidden="true"
                className="mt-0.5 h-5 w-5 shrink-0 text-six-yel"
              />
              <div className="min-w-0">
                <dt className="font-label text-[11px] text-white/70">
                  Dirección
                </dt>
                <dd className="text-base font-semibold leading-snug">
                  {store.address}
                </dd>
              </div>
            </div>
            {store.phone ? (
              <div className="flex items-start gap-3 bg-six-night/30 px-6 py-4 md:px-8">
                <IoCallOutline
                  aria-hidden="true"
                  className="mt-0.5 h-5 w-5 shrink-0 text-six-yel"
                />
                <div className="min-w-0">
                  <dt className="font-label text-[11px] text-white/70">
                    Teléfono
                  </dt>
                  <dd className="text-base font-semibold leading-snug">
                    {store.phone}
                  </dd>
                </div>
              </div>
            ) : null}
          </dl>

          <div className="flex flex-wrap gap-2.5 p-6 md:px-8">
            {whatsappUrl ? (
              <SixButton
                href={whatsappUrl}
                external
                title={`Contactar a ${store.name} por WhatsApp`}
                variant="whatsapp"
                icon={<IoLogoWhatsapp />}
              >
                Escribir por WhatsApp
              </SixButton>
            ) : null}
            <SixButton
              href={directionsUrl}
              external
              title={`Ver ruta a ${store.name} en Google Maps`}
              variant="dark"
              icon={<IoNavigateOutline />}
            >
              Cómo llegar
            </SixButton>
          </div>
        </div>
      </div>

      <div className="flex-1">
        <h2 className="mb-4 text-3xl font-extrabold tracking-[-0.04em]">
          Torneos pendientes
        </h2>

        {tournaments.length > 0 ? (
          <div className="space-y-4">
            {tournaments.map((tournament) => (
              <StoreTournamentCard
                key={tournament.id}
                tournament={tournament}
              />
            ))}
          </div>
        ) : (
          <p className="rounded-2xl bg-six-surface p-6 text-six-mut shadow-six-soft">
            Esta sede no tiene torneos programados por ahora.
          </p>
        )}
      </div>
    </div>
  );
}
