import Link from "next/link";
import { FaFacebookF, FaWhatsapp } from "react-icons/fa";
import { FaXTwitter } from "react-icons/fa6";
import type { PublicNewsCard, PublicNewsDetail } from "@/interfaces";
import { MarkdownContent } from "@/components/ui/markdown/MarkdownContent";
import { SixSectionHeading } from "@/components/ui/six/SixSectionHeading";
import { SixTag } from "@/components/ui/six/SixTag";
import { NewsCarousel } from "./NewsCarousel";
import { newsImageFallbacks } from "@/models/media-fallbacks.models";
import { FallbackImage } from "@/components/ui/image/FallbackImage";

type Props = {
  news: PublicNewsDetail;
  recommended: PublicNewsCard[];
};

const formatNewsDate = (value?: string | null) => {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const parts = new Intl.DateTimeFormat("es-CO", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).formatToParts(date);
  const day = parts.find((part) => part.type === "day")?.value ?? "";
  const month = parts.find((part) => part.type === "month")?.value ?? "";
  const year = parts.find((part) => part.type === "year")?.value ?? "";
  return `${day} de ${month} ${year}`;
};

export const PublicNewsDetailView = ({ news, recommended }: Props) => {
  const categoryLabel = news.categoryName ?? "Sin categoría";
  const formattedDate = formatNewsDate(news.publishedAt);
  const shareUrl = `https://soulsinxtinction.com/noticias/${news.slug}`;
  const whatsappShareLink = `https://wa.me/?text=${encodeURIComponent(
    shareUrl,
  )}`;
  const facebookShareLink = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(
    shareUrl,
  )}`;
  const xShareLink = `https://twitter.com/intent/tweet?url=${encodeURIComponent(
    shareUrl,
  )}`;
  const shareButtonClass =
    "grid h-10 w-10 place-items-center rounded-full shadow-six-soft transition duration-200 hover:-translate-y-1 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-six-vio";

  return (
    <article className="bg-six-paper font-display text-six-ink">
      <header className="mx-auto w-full max-w-5xl px-4 pt-10 sm:px-6 lg:px-8 lg:pt-14">
        <Link
          href="/noticias"
          title="Volver a noticias"
          className="font-label text-xs underline decoration-six-pink decoration-2 underline-offset-4 hover:text-six-mag"
        >
          Todas las noticias
        </Link>
        <div className="mt-6 flex flex-wrap items-center gap-2.5">
          <SixTag>{categoryLabel}</SixTag>
          <span className="font-label text-xs text-six-mut">
            {formattedDate}
          </span>
        </div>
        <h1 className="mt-3 text-[clamp(2.25rem,6vw,4.5rem)] font-extrabold leading-[1] tracking-[-0.05em] motion-safe:animate-six-wipe">
          {news.title}
        </h1>
        <div className="mt-5 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          {news.subtitle ? (
            <p className="max-w-2xl text-xl text-six-mut md:text-2xl">
              {news.subtitle}
            </p>
          ) : (
            <span />
          )}
          <div className="flex shrink-0 items-center gap-2">
            <Link
              href={whatsappShareLink}
              target="_blank"
              rel="noopener noreferrer"
              title="Compartir en WhatsApp"
              aria-label="Compartir en WhatsApp"
              className={`${shareButtonClass} bg-[#25d366] text-white`}
            >
              <FaWhatsapp className="h-4 w-4" />
            </Link>
            <Link
              href={facebookShareLink}
              target="_blank"
              rel="noopener noreferrer"
              title="Compartir en Facebook"
              aria-label="Compartir en Facebook"
              className={`${shareButtonClass} bg-[#1877f2] text-white`}
            >
              <FaFacebookF className="h-4 w-4" />
            </Link>
            <Link
              href={xShareLink}
              target="_blank"
              rel="noopener noreferrer"
              title="Compartir en X"
              aria-label="Compartir en X"
              className={`${shareButtonClass} bg-black text-white`}
            >
              <FaXTwitter className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </header>

      <div className="mx-auto mt-8 w-full max-w-6xl px-3 sm:px-6 lg:px-8">
        <div className="relative aspect-[16/9] w-full overflow-hidden rounded-[2rem] bg-six-ink/5 shadow-six-pop lg:rounded-[3rem]">
          <FallbackImage
            src={news.featuredImage}
            fallbackSrc={newsImageFallbacks.banners}
            alt={news.title}
            title={news.title}
            fill
            priority
            sizes="(min-width: 1152px) 1152px, 100vw"
            className="object-cover"
          />
        </div>
      </div>

      <div className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6 lg:py-14">
        <MarkdownContent
          content={news.content}
          className="text-base md:text-lg"
        />
      </div>

      <section className="mx-auto w-full max-w-7xl px-4 pb-16 sm:px-6 lg:px-8">
        <SixSectionHeading
          title="Otras noticias"
          linkLabel="Ver todas las noticias"
          linkHref="/noticias"
        />
        <NewsCarousel items={recommended} />
      </section>
    </article>
  );
};
