import Image from "next/image";
import clsx from "clsx";
import type { CSSProperties } from "react";
import { toAssetStorageUrl } from "@/utils/asset-path";
import { CARD_BACK_IMAGE, TUTORIAL_CARDS } from "./tutorial-cards";
import type { CardState } from "./tutorial-types";

type Props = {
  card: CardState;
  // Carta del rival: se ve de cabeza, como en una mesa real.
  flipped?: boolean;
  className?: string;
};

// Carta del tutorial. El contenedor exterior lleva la marca de animación y
// conserva su caja aunque la carta esté girada, para medir bien el traslado.
export const TutorialCard = ({ card, flipped = false, className }: Props) => {
  const definition = TUTORIAL_CARDS[card.card];

  return (
    <div
      data-flip-id={card.id}
      data-flip-from={card.from}
      className={clsx(
        "relative",
        // Girada ocupa una caja apaisada del mismo tamaño que la carta.
        card.turned ? "aspect-[7/5]" : "aspect-[5/7]",
        className,
      )}
    >
      <div
        key={card.damage}
        // El rival golpea hacia abajo; tú, hacia arriba.
        style={{ "--six-hit": flipped ? "14%" : "-14%" } as CSSProperties}
        className={clsx(
          "absolute overflow-hidden rounded-[7%/5%] bg-six-night shadow-[0_2px_8px_rgb(0_0_0/0.45)] ring-1 ring-black/40 transition duration-300",
          card.turned
            ? "left-1/2 top-1/2 aspect-[5/7] h-[140%] -translate-x-1/2 -translate-y-1/2 brightness-[0.6]"
            : "inset-0",
          card.turned ? (flipped ? "-rotate-90" : "rotate-90") : null,
          // Una unidad que acaba de recibir daño se sacude.
          card.damage > 0 && !card.turned && "motion-safe:animate-six-hit",
        )}
      >
        <Image
          src={
            card.faceDown
              ? CARD_BACK_IMAGE
              : toAssetStorageUrl(definition.image)
          }
          alt={card.faceDown ? "Carta boca abajo" : definition.name}
          fill
          sizes="(min-width: 1024px) 96px, 14vw"
          className={clsx(
            "object-cover",
            flipped && !card.turned && "rotate-180",
          )}
        />
      </div>
      {card.damage > 0 ? (
        <span
          className="absolute -right-1 -top-1 z-10 grid h-4 min-w-4 place-items-center rounded-full bg-six-pink px-1 text-[9px] font-extrabold leading-none text-white shadow motion-safe:animate-six-pop sm:h-6 sm:min-w-6 sm:text-xs"
          aria-label={`${card.damage} de daño`}
        >
          -{card.damage}
        </span>
      ) : null}
    </div>
  );
};
