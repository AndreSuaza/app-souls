"use client";

import {
  useMemo,
  useState,
  useEffect,
  useTransition,
  type MouseEvent,
} from "react";
import Link from "next/link";
import { usePathname, useSearchParams, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  IoChevronDownOutline,
  IoHeart,
  IoHeartOutline,
  IoTrophy,
} from "react-icons/io5";
import { FaFacebookF, FaWhatsapp } from "react-icons/fa";
import { FaXTwitter } from "react-icons/fa6";
import clsx from "clsx";
import { toggleDeckLikeAction } from "@/actions";
import type { Deck } from "@/interfaces";
import { encodeDecklistForQueryParam } from "@/utils/decklist";

interface Props {
  deck: Deck;
  tournamentName?: string | null;
  hasSession?: boolean;
  isLiked?: boolean;
}

export const DeckInfoPanel = ({
  deck,
  tournamentName,
  hasSession = false,
  isLiked = false,
}: Props) => {
  const [isDescriptionOpen, setIsDescriptionOpen] = useState(false);
  const [liked, setLiked] = useState(isLiked);
  const [likesCount, setLikesCount] = useState(deck.likesCount);
  const [, startTransition] = useTransition();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const router = useRouter();
  const formattedDate = useMemo(() => {
    const date = new Date(deck.createdAt);
    return date.toLocaleDateString("es-CO", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
  }, [deck.createdAt]);

  const nickname = deck.user.nickname ?? "Sin jugador";
  const archetypeName = deck.archetype?.name?.trim() || "Sin arquetipo";
  const description = deck.description?.trim() || "Sin descripción disponible.";
  const deckShareUrl = useMemo(() => {
    if (!deck.cards) return "https://soulsinxtinction.com/laboratorio";
    // Convierte la lista serializada al transporte versionado d1_ para compartirla.
    const encodedDecklist = encodeDecklistForQueryParam(deck.cards);
    return `https://soulsinxtinction.com/laboratorio?decklist=${encodedDecklist}`;
  }, [deck.cards]);
  const whatsappShareLink = `https://wa.me/?text=${encodeURIComponent(
    deckShareUrl,
  )}`;
  const facebookShareLink = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(
    deckShareUrl,
  )}`;
  const xShareLink = `https://twitter.com/intent/tweet?url=${encodeURIComponent(
    deckShareUrl,
  )}`;
  const infoTextClass =
    "text-2xl sm:text-4xl font-extrabold tracking-[-0.04em] text-six-ink";
  const subTextClass =
    "font-label text-xs text-six-mut";
  const hoverTextClass =
    "transition-colors hover:text-six-mag";
  const shareButtonClass =
    "inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full shadow-six-soft transition duration-200 hover:-translate-y-1 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-six-vio";

  useEffect(() => {
    setLiked(isLiked);
  }, [isLiked]);

  useEffect(() => {
    setLikesCount(deck.likesCount);
  }, [deck.likesCount]);

  const handleLikeClick = (event: MouseEvent<HTMLButtonElement>) => {
    event.preventDefault();
    if (!hasSession) {
      const query = searchParams?.toString();
      const currentUrl = query ? `${pathname}?${query}` : pathname;
      router.push(`/auth/login?callbackUrl=${encodeURIComponent(currentUrl)}`);
      return;
    }
    const nextLiked = !liked;
    setLiked(nextLiked);
    setLikesCount((prev) => {
      const nextCount = nextLiked ? prev + 1 : prev - 1;
      return Math.max(0, nextCount);
    });

    startTransition(async () => {
      try {
        const result = await toggleDeckLikeAction({
          deckId: deck.id,
          like: nextLiked,
        });
        setLiked(result.liked);
      } catch {
        setLiked((prev) => {
          const reverted = !prev;
          setLikesCount((count) => {
            const nextCount = reverted ? count + 1 : count - 1;
            return Math.max(0, nextCount);
          });
          return reverted;
        });
      }
    });
  };

  return (
    <section className="text-six-ink">
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <h1 className={`text-xl font-semibold ${infoTextClass}`}>
              {deck.name}
            </h1>
            <span className="h-5 w-px bg-six-ink/10" />
            {deck.user.nickname ? (
              <Link
                href={`/perfil/${encodeURIComponent(deck.user.nickname)}`}
                className={`${infoTextClass} transition hover:text-six-mag`}
                title={`Ver perfil de ${nickname}`}
              >
                {nickname}
              </Link>
            ) : (
              <span className={infoTextClass}>{nickname}</span>
            )}
          </div>
          <div className="flex items-center gap-3 text-base text-six-ink">
            <span className="flex h-8 items-center rounded-xl border border-six-vio/40 bg-six-vio/10 px-2 text-xs font-semibold uppercase tracking-wide text-six-mag">
              {archetypeName}
            </span>
            <span className="h-5 w-px bg-six-ink/10" />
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
            <button
              type="button"
              onClick={handleLikeClick}
              title="Marcar como favorito"
              aria-label="Marcar como favorito"
              className="inline-flex h-9 items-center gap-2 rounded-full bg-six-surface px-3 text-[#ff3040] shadow-six-soft ring-1 ring-six-ink/10 transition hover:scale-105"
            >
              <span className="relative block h-5 w-5">
                <IoHeart
                  className={clsx(
                    "absolute inset-0 h-5 w-5 text-[#ff3040] transition-all duration-200 ease-out",
                    liked ? "scale-110 opacity-100" : "scale-75 opacity-0",
                  )}
                />
                <IoHeartOutline
                  className={clsx(
                    "absolute inset-0 h-5 w-5 transition-all duration-200 ease-out",
                    liked ? "scale-75 opacity-0" : "scale-100 opacity-100",
                  )}
                />
              </span>
              <span className={subTextClass}>{likesCount}</span>
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className={`flex items-center gap-3 ${subTextClass}`}>
            <p>{formattedDate}</p>
            <span className="h-4 w-px bg-six-ink/10" />
            <button
              type="button"
              onClick={() => setIsDescriptionOpen((prev) => !prev)}
              className={clsx(
                "flex items-center gap-1",
                subTextClass,
                hoverTextClass,
              )}
            >
              {isDescriptionOpen ? "Ocultar descripción" : "Ver descripción"}
              <IoChevronDownOutline
                className={`transition-transform ${
                  isDescriptionOpen ? "rotate-180" : ""
                }`}
              />
            </button>
          </div>

          {deck.tournamentId && tournamentName ? (
            <Link
              href={`/torneos/${deck.tournamentId}`}
              className={clsx(
                "flex items-center gap-2",
                subTextClass,
                hoverTextClass,
              )}
              title="Ver torneo"
              target="_blank"
              rel="noreferrer"
            >
              <IoTrophy className="text-lg text-amber-400" />
              <span>{tournamentName}</span>
            </Link>
          ) : null}
        </div>
      </div>

      <AnimatePresence initial={false}>
        {isDescriptionOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25, ease: "easeOut" }}
            className="overflow-hidden"
          >
            {/* Animamos la altura para revelar la descripción sin reflow brusco */}
            <div className={`mt-4 ${subTextClass}`}>{description}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
};
