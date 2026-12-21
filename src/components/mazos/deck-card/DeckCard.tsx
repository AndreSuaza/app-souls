"use client";

import { cardImageBlurDataURL } from "@/models/images.models";
import Link from "next/link";
import {
  IoLockClosed,
  IoPersonCircleOutline,
  IoTrash,
  IoTrophy,
} from "react-icons/io5";
import { useMemo, type MouseEvent, type KeyboardEvent } from "react";
import { useRouter } from "next/navigation";
import type { Deck } from "@/interfaces";
import { deckCardImageFallback } from "@/models/media-fallbacks.models";
import { FallbackImage } from "@/components/ui/image/FallbackImage";
import { resolveCardImageUrl } from "@/utils/card-image";
import { formatLongDate } from "@/utils/date-format";
import { toTitleCase } from "@/utils/text-case";

interface Props {
  mazo: Deck;
  showDeleteButton?: boolean;
  onDeleteClick?: (deckId: string) => void;
  href?: string;
  onCardClick?: (deck: Deck, event: MouseEvent<HTMLAnchorElement>) => void;
}

export const DeckCard = ({
  mazo,
  showDeleteButton = false,
  onDeleteClick,
  href,
  onCardClick,
}: Props) => {
  const router = useRouter();
  const archetypeName = mazo.archetype?.name ?? "";
  const hasArchetype = archetypeName.trim().length > 0;
  const nickname = toTitleCase(mazo.user.nickname ?? "Sin jugador");
  const formattedDate = useMemo(
    () => formatLongDate(mazo.createdAt),
    [mazo.createdAt],
  );
  const imageSrc = resolveCardImageUrl({ imageKey: mazo.imagen });

  const handleNicknameClick = (
    event: MouseEvent<HTMLSpanElement> | KeyboardEvent<HTMLSpanElement>,
  ) => {
    event.preventDefault();
    event.stopPropagation();
    if (!mazo.user.nickname) return;
    router.push(`/perfil/${encodeURIComponent(mazo.user.nickname)}`);
  };

  return (
    <article className="group relative h-full w-full rounded-2xl bg-six-surface shadow-six-soft transition-all hover:shadow-six-pop overflow-hidden duration-300 transform-gpu hover:-translate-y-2">
      {(showDeleteButton || !mazo.visible) && (
        <div className="absolute left-2 top-2 z-20 flex flex-col items-start gap-1">
          {showDeleteButton && (
            <button
              type="button"
              onClick={(event) => {
                event.preventDefault();
                event.stopPropagation();
                onDeleteClick?.(mazo.id);
              }}
              title="Eliminar mazo"
              aria-label="Eliminar mazo"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-white text-six-night shadow-six-soft transition hover:scale-105"
            >
              <IoTrash className="h-4 w-4" />
            </button>
          )}

          {mazo.visible === false && (
            <span
              title="Mazo privado"
              aria-label="Mazo privado"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-white text-six-night shadow-six-soft"
            >
              <IoLockClosed className="h-4 w-4" />
            </span>
          )}
        </div>
      )}

      <Link
        href={href ?? `/mazos/${mazo.id}`}
        className="flex h-full flex-col rounded-2xl"
        onClick={(event) => onCardClick?.(mazo, event)}
        title={`Ver mazo ${mazo.name}`}
      >
        <div className="relative h-56 w-full shrink-0 overflow-hidden">
          <FallbackImage
            src={imageSrc}
            fallbackSrc={deckCardImageFallback}
            alt={mazo.name}
            title={mazo.name}
            placeholder="blur"
            blurDataURL={cardImageBlurDataURL}
            fill
            sizes="(min-width: 1280px) 16vw, (min-width: 1024px) 20vw, (min-width: 768px) 28vw, 46vw"
            className="scale-110 object-cover"
            priority={false}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/30 to-transparent" />
        </div>

        <div className="flex flex-1 flex-col bg-six-surface px-3 py-3">
          <div className="flex items-start justify-between gap-3">
            <h3 className="line-clamp-2 text-base font-extrabold leading-tight tracking-[-0.02em] text-six-ink">
              {toTitleCase(mazo.name)}
            </h3>
            <div className="flex min-w-[96px] justify-end">
              <div className="rounded-xl border border-six-vio/40 bg-six-vio/10 px-2 py-1 text-[10px] font-semibold uppercase tracking-wide text-six-mag">
                {hasArchetype ? archetypeName : "Sin arquetipo"}
              </div>
            </div>
          </div>

          <div className="mt-auto flex items-end justify-between gap-3 pt-2">
            <div className="space-y-1">
              <p className="flex items-center gap-1 text-xs text-six-mut">
                <IoPersonCircleOutline
                  aria-hidden="true"
                  className="h-4 w-4 shrink-0 text-six-vio"
                />
                {mazo.user.nickname ? (
                  <span
                    role="link"
                    tabIndex={0}
                    onClick={handleNicknameClick}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" || event.key === " ") {
                        handleNicknameClick(event);
                      }
                    }}
                    className="cursor-pointer underline decoration-transparent transition hover:decoration-six-vio hover:text-six-mag"
                    title={`Ver perfil de ${nickname}`}
                  >
                    {nickname}
                  </span>
                ) : (
                  nickname
                )}
              </p>
              <p className="text-xs text-six-mut">
                {formattedDate}
              </p>
            </div>
            {mazo.tournamentId ? (
              <div
                className="inline-flex h-8 w-8 items-center justify-center"
                title="Mazo usado en torneo"
              >
                <IoTrophy className="h-5 w-5 text-amber-400" />
              </div>
            ) : null}
          </div>
        </div>
      </Link>
    </article>
  );
};
