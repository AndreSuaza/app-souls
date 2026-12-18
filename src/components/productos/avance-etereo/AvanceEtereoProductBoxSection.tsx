import Image from "next/image";
import Link from "next/link";

export function AvanceEtereoProductBoxSection() {
  return (
    <section className="mx-3 my-4 overflow-hidden rounded-[2rem] sm:mx-6 lg:mx-8 bg-[#102028]/80 text-white backdrop-blur-sm">
      <div className="mx-auto grid w-full max-w-6xl grid-cols-1 items-center gap-10 px-6 py-16 lg:grid-cols-[1fr_1.1fr] lg:px-10 lg:py-24">
        <div className="space-y-6 text-center lg:text-left">
          <h2 className="text-3xl font-extrabold leading-none tracking-[-0.04em] sm:text-5xl">
            Avance Etéreo: Nuevos mundos despiertan
          </h2>
          <p className="text-sm leading-relaxed text-slate-200 sm:text-base">
            <b>Avance Etéreo</b>, una expansión llena de poder, nuevos mundos
            por descubrir, nuevas mecánicas y mucha diversión.
            <br />
            <b>
              Conócela, juega, descubre todo lo que trae y compártela con tus
              amigos.
            </b>
          </p>
          <Link
            href="https://wa.me/573180726340?text=Hola%2C+me+gustar%C3%ADa+conocer+m%C3%A1s+de+sus+productos+de+la+colecci%C3%B3n+Avance+Et%C3%A9reo."
            target="_blank"
            rel="noreferrer"
            title="Contactar por WhatsApp"
            className="inline-flex items-center justify-center rounded-full bg-[#7BE7DE] h-11 px-6 text-sm font-bold text-[#081018] transition duration-200 hover:-translate-y-0.5 hover:brightness-110"
          >
            Pídelo ya
          </Link>
        </div>

        <div className="flex justify-center lg:justify-center">
          <Image
            src="/product-pages/avance-etereo/product-box.webp"
            alt="Caja Avance Etéreo"
            title="Caja Avance Etéreo"
            width={560}
            height={451}
            sizes="(min-width: 1024px) 500px, 90vw"
            className="h-auto w-full max-w-[340px] object-contain lg:max-w-[540px]"
          />
        </div>
      </div>
    </section>
  );
}
