import Image from "next/image";
import type { ReactNode } from "react";
import { IoSparkles } from "react-icons/io5";
import { MDXRemote } from "next-mdx-remote/rsc";
import type { Decklist } from "@/interfaces";
import { ProductDeckCollection } from "@/components/productos/complete-collection/ProductDeckCollection";
import { SixSectionHeading } from "@/components/ui/six/SixSectionHeading";
import { resolveCardImageUrl } from "@/utils/card-image";
import { SixTag } from "@/components/ui/six/SixTag";

interface Props {
  name: string;
  code: string;
  description: string;
  backgroundImage: string;
  imageAlt: string;
  decklist: Decklist[];
}

// La descripción llega como MDX desde el panel. Se parte en la introducción
// (antes del primer encabezado) y el contenido de la caja (el resto), para
// mostrar cada parte con su propio diseño en lugar de un bloque de texto.
const splitDescription = (description: string) => {
  const headingIndex = description.search(/^#{1,6}\s/m);
  if (headingIndex <= 0) return { intro: description, contents: "" };

  return {
    intro: description.slice(0, headingIndex).trim(),
    contents: description.slice(headingIndex).trim(),
  };
};

const introClassName =
  "space-y-4 text-lg leading-relaxed text-six-ink sm:text-xl [&_strong]:font-extrabold";

// Los textos del panel llegan con mayúsculas dispares ("CONTIENE", "todo
// distribuido..."): se dejan con mayúscula inicial sin tocar nombres propios.
const sentenceCase = (value: ReactNode): ReactNode => {
  if (typeof value !== "string" || value.length === 0) return value;
  const text = value === value.toUpperCase() ? value.toLowerCase() : value;
  return text.charAt(0).toUpperCase() + text.slice(1);
};

// Cada línea del contenido ("46 Comunes") se muestra como una ficha con la
// cantidad en grande; si la línea no empieza por un número, va solo el texto.
const ContentsItem = ({ children }: { children?: ReactNode }) => {
  const text = typeof children === "string" ? children : null;
  const match = text?.match(/^(\d+)\s+(.+)$/);

  return (
    <li className="flex items-center gap-3 rounded-2xl bg-white/10 p-3 ring-1 ring-white/10">
      {match ? (
        <>
          <span className="flex h-12 min-w-12 items-center justify-center rounded-xl bg-six-yel px-2 text-2xl font-extrabold tracking-[-0.04em] text-six-night">
            {match[1]}
          </span>
          <span className="font-bold">{sentenceCase(match[2])}</span>
        </>
      ) : (
        <span className="px-1 font-bold">{children}</span>
      )}
    </li>
  );
};

const contentsComponents = {
  h2: (props: { children?: ReactNode }) => (
    <h2 className="text-3xl font-extrabold leading-none tracking-[-0.04em] sm:text-4xl">
      {props.children}
    </h2>
  ),
  h3: (props: { children?: ReactNode }) => (
    <h2 className="text-3xl font-extrabold leading-none tracking-[-0.04em] sm:text-4xl">
      {sentenceCase(props.children)}
    </h2>
  ),
  ul: (props: { children?: ReactNode }) => (
    <ul className="mt-5 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
      {props.children}
    </ul>
  ),
  li: ContentsItem,
  h4: (props: { children?: ReactNode }) => (
    <p className="mt-4 text-white/75">{sentenceCase(props.children)}</p>
  ),
  h5: (props: { children?: ReactNode }) => (
    <p className="mt-5 flex items-start gap-3 rounded-2xl bg-six-yel px-5 py-4 font-medium text-six-night [&_strong]:font-extrabold">
      <IoSparkles aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0" />
      <span>{props.children}</span>
    </p>
  ),
};

const fanClassNames = [
  "-translate-x-[105%] -rotate-12",
  "-translate-x-1/2 -translate-y-4",
  "translate-x-[5%] rotate-12",
];

// Página de producto común: portada con el arte de la expansión, ficha con la
// descripción y la colección completa de cartas.
export const ProductPageView = ({
  name,
  code,
  description,
  backgroundImage,
  imageAlt,
  decklist,
}: Props) => {
  const { intro, contents } = splitDescription(description);
  // Tres cartas de la colección acompañan el texto, repartidas por la lista
  // para que no salgan tres copias del mismo tipo.
  const step = Math.max(1, Math.floor(decklist.length / 3));
  const featuredCards = [0, step, step * 2]
    .map((index) => decklist[index]?.card)
    .filter((card, index, list) => card && list.indexOf(card) === index);

  return (
  <div className="bg-six-paper font-display text-six-ink">
    <section className="relative isolate overflow-hidden bg-six-night text-white">
      <Image
        src={backgroundImage}
        alt=""
        fill
        priority
        sizes="100vw"
        className="-z-20 object-cover object-left-top motion-safe:animate-six-kenburns"
      />
      <div className="absolute inset-0 -z-10 bg-gradient-to-t from-six-night via-six-night/60 to-six-night/20 lg:bg-gradient-to-l" />

      <div className="mx-auto grid w-full max-w-7xl items-center gap-8 px-4 pb-28 pt-10 sm:px-6 lg:grid-cols-2 lg:gap-12 lg:px-8 lg:pb-36 lg:pt-16">
        <div className="flex justify-center">
          <Image
            src={`/product-pages/${code.toLowerCase()}s.webp`}
            alt={imageAlt}
            title={imageAlt}
            width={520}
            height={520}
            priority
            className="h-auto w-full max-w-[260px] -rotate-3 drop-shadow-[0_30px_40px_rgba(0,0,0,0.55)] motion-safe:animate-six-pop sm:max-w-sm lg:max-w-md"
          />
        </div>

        <div className="motion-safe:animate-six-rise">
          <SixTag tone="yellow">Producto oficial</SixTag>
          <h1 className="mt-4 text-5xl font-extrabold leading-[0.9] tracking-[-0.05em] sm:text-7xl">
            {name}
          </h1>
          <div className="mt-6 flex flex-wrap gap-2">
            {decklist.length > 0 ? (
              <span className="rounded-full bg-white px-4 py-2 text-sm font-bold text-six-night">
                {decklist.length} cartas distintas
              </span>
            ) : null}
            <span className="rounded-full bg-white/15 px-4 py-2 font-label text-xs text-white ring-1 ring-white/25">
              {code}
            </span>
          </div>
        </div>
      </div>
    </section>

    <section className="relative z-10 mx-auto -mt-20 w-full max-w-7xl px-4 sm:px-6 lg:-mt-24 lg:px-8">
      <div className="grid items-center gap-8 rounded-[2rem] bg-six-surface p-6 shadow-six-pop sm:p-10 lg:grid-cols-[1.25fr_1fr]">
        <div>
          <SixTag tone="pink">La historia</SixTag>
          <div className={`mt-4 ${introClassName}`}>
            <MDXRemote source={intro} />
          </div>
        </div>

        {featuredCards.length > 0 ? (
          <div
            aria-hidden="true"
            className="relative mx-auto h-56 w-full max-w-sm sm:h-72"
          >
            {featuredCards.map((card, index) => (
              <Image
                key={card.id}
                src={resolveCardImageUrl(card)}
                alt=""
                width={300}
                height={431}
                sizes="180px"
                className={`absolute bottom-0 left-1/2 w-32 rounded-xl shadow-six-pop transition duration-300 hover:z-10 hover:-translate-y-3 sm:w-44 ${fanClassNames[index]}`}
              />
            ))}
          </div>
        ) : null}
      </div>
    </section>

    {contents ? (
      <section className="mx-auto mt-6 w-full max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="relative isolate overflow-hidden rounded-[2rem] bg-six-night p-6 text-white sm:p-10">
          <div
            aria-hidden="true"
            className="absolute -right-24 -top-24 -z-10 h-72 w-72 rounded-full bg-six-pulse opacity-60 blur-3xl"
          />
          <MDXRemote source={contents} components={contentsComponents} />
        </div>
      </section>
    ) : null}

    <section className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      <SixSectionHeading
        title="La colección completa"
        description="Toca una carta para verla en detalle."
      />
      <ProductDeckCollection decklist={decklist} />
    </section>
  </div>
  );
};
