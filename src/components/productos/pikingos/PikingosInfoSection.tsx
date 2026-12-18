"use client";

import Image from "next/image";
import Link from "next/link";

export function PikingosInfoSection() {
  return (
    <>
      {/* Referencia modo light: bg-white text-slate-900, texto text-slate-700 y boton text-purple-600 */}
      <section className="mx-3 my-4 overflow-hidden rounded-[2rem] sm:mx-6 lg:mx-8 bg-tournament-dark-surface text-white">
        <div className="mx-auto grid w-full max-w-6xl grid-cols-1 items-center gap-10 px-6 py-16 lg:grid-cols-[1fr_1.1fr] lg:px-10 lg:py-20">
          <div className="space-y-6 text-center lg:text-left">
            <h2 className="text-3xl font-extrabold leading-none tracking-[-0.04em] sm:text-5xl">
              ¿Por qué jugar Pikingos?
            </h2>
            <p className="text-sm leading-relaxed text-slate-200 sm:text-base">
              Este mazo estructurado está diseñado para jugadores que disfrutan
              un estilo agresivo y táctico, combinando unidades resistentes con
              efectos que castigan el campo rival. Los Pikingos destacan por su
              capacidad de demoler estructuras, generar ventaja a través del
              desgaste y mantener la agresividad turno tras turno.
            </p>
            <Link
              href="https://wa.me/573180726340?text=Hola%2C+me+gustar%C3%ADa+conocer+m%C3%A1s+de+sus+productos+de+la+colecci%C3%B3n+Pikingos."
              target="_blank"
              rel="noreferrer"
              title="Contactar por WhatsApp"
              className="inline-flex items-center justify-center rounded-full bg-[#c4a5ff] h-11 px-6 text-sm font-bold text-[#1a0a2e] transition duration-200 hover:-translate-y-0.5 hover:brightness-110"
            >
              Pídelo ya
            </Link>
          </div>

          <div className="flex justify-center lg:justify-center lg:-ml-4">
            <Image
              src="/product-pages/pikingos/mokut-cajas-pikingos.webp"
              alt="Cajas Pikingos"
              title="Cajas Pikingos"
              width={340}
              height={285}
              className="h-auto w-full max-w-[300px] object-contain cursor-crosshair"
            />
          </div>
        </div>
      </section>
    </>
  );
}
