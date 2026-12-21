"use client";

import { useMemo, useState, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  IoChevronDownOutline,
  IoShareSocialOutline,
  IoTrophy,
} from "react-icons/io5";
import { FaFacebookF, FaWhatsapp } from "react-icons/fa";
import { FaXTwitter } from "react-icons/fa6";
import clsx from "clsx";
import type { Deck } from "@/interfaces";
import { SixTitleText } from "@/components/ui/six/SixTitleText";
import { getAvatarUrl } from "@/utils/avatar-image";
import { formatLongDate } from "@/utils/date-format";
import { encodeDecklistForQueryParam } from "@/utils/decklist";
import { toTitleCase } from "@/utils/text-case";

interface Props {
  deck: Deck;
  tournamentName?: string | null;
  // Abre el modal para compartir el mazo.
  onShare?: () => void;
  // Botones de acción del mazo (Jugar, Clonar, Editar), a la derecha del título.
  actions?: ReactNode;
}

export const DeckInfoPanel = ({
  deck,
  tournamentName,
  onShare,
  actions,
}: Props) => {
  const [isDescriptionOpen, setIsDescriptionOpen] = useState(false);
  const formattedDate = useMemo(
    () => formatLongDate(deck.createdAt),
    [deck.createdAt],
  );

  const nickname = toTitleCase(deck.user.nickname ?? "Sin jugador");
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
  const subTextClass = "font-label text-xs text-six-mut";
  const hoverTextClass = "transition-colors hover:text-six-mag";
  const shareButtonClass =
    "inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full shadow-six-soft transition duration-200 hover:-translate-y-1 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-six-vio";

  return (
    <section className="text-six-ink">
      <div className="flex flex-col gap-3">
        {/* Título y acciones comparten fila para que los botones queden alineados con el nombre. */}
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
          <h1 className="min-w-0 text-3xl font-extrabold leading-[1.05] tracking-[-0.04em] text-six-ink sm:text-5xl">
            <SixTitleText text={toTitleCase(deck.name)} />
          </h1>
          {actions ? <div className="shrink-0">{actions}</div> : null}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-4">
          {/* El jugador va en su propia línea, con su avatar, para no confundirlo con el nombre del mazo. */}
          <p className="flex items-center gap-2 text-base">
            <Image
              src={getAvatarUrl(deck.user.image)}
              alt=""
              width={56}
              height={56}
              className="h-7 w-7 shrink-0 rounded-full object-cover ring-2 ring-six-vio/40"
            />
            {deck.user.nickname ? (
              <Link
                href={`/perfil/${encodeURIComponent(deck.user.nickname)}`}
                className="font-bold text-six-ink transition-colors hover:text-six-mag"
                title={`Ver perfil de ${nickname}`}
              >
                {nickname}
              </Link>
            ) : (
              <span className="font-bold text-six-ink">{nickname}</span>
            )}
          </p>
          <div className="flex items-center gap-3 text-base text-six-ink">
            <span className="flex h-8 items-center rounded-lg bg-six-vio px-3 font-label text-xs text-white">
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
            {onShare ? (
              <button
                type="button"
                onClick={onShare}
                title="Compartir mazo"
                aria-label="Compartir mazo"
                className={`${shareButtonClass} bg-six-yel text-six-night`}
              >
                <IoShareSocialOutline className="h-4 w-4" />
              </button>
            ) : null}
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
