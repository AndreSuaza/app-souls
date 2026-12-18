import Image from "next/image";
import Link from "next/link";
import clsx from "clsx";
import { SixSectionHeading } from "@/components/ui/six/SixSectionHeading";
import { communityPhotos } from "@/models/home-community.models";

export const HomeCommunity = () => (
  <section>
    <SixSectionHeading
      title="Experiencia de la comunidad"
      description="Torneos, encuentros y creaciones de quienes juegan Souls In Xtinction."
    />
    <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
      {communityPhotos.map((photo, index) => {
        // La primera foto ocupa el doble para abrir la galería.
        const isLead = index === 0;
        const figure = (
          <figure
            className={clsx(
              "group relative h-full overflow-hidden rounded-3xl bg-six-surface shadow-six-soft",
              isLead ? "aspect-[4/3] lg:aspect-auto" : "aspect-[4/5]",
            )}
          >
            <Image
              src={photo.src}
              alt={photo.alt}
              title={photo.caption}
              fill
              sizes={
                isLead
                  ? "(min-width: 1024px) 50vw, 100vw"
                  : "(min-width: 1024px) 25vw, 50vw"
              }
              className="object-cover transition-transform duration-700 group-hover:scale-105"
            />
            <figcaption className="absolute bottom-3 left-3 -rotate-2 rounded-md bg-six-yel px-2 py-1 font-label text-[11px] leading-none text-six-night">
              {photo.caption}
            </figcaption>
          </figure>
        );

        return (
          <li
            key={photo.src}
            className={clsx(isLead && "col-span-2 lg:row-span-2")}
          >
            {photo.href ? (
              <Link
                href={photo.href}
                title={`Ver la noticia de ${photo.caption}`}
                className="block h-full rounded-3xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-six-vio"
              >
                {figure}
              </Link>
            ) : (
              figure
            )}
          </li>
        );
      })}
    </ul>
  </section>
);
