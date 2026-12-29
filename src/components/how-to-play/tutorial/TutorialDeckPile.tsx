import Image from "next/image";
import { CARD_BACK_IMAGE } from "./tutorial-cards";

type Props = {
  label: string;
  count: number;
  // Imagen de la carta de arriba cuando el mazo va boca arriba (limbo).
  faceUpImage?: string;
  // Mazo del rival: se ve de cabeza.
  flipped?: boolean;
  // Se baraja: una carta acaba de volver al mazo.
  shuffling?: boolean;
};

// Mazo boca abajo con el número de cartas que le quedan.
export const TutorialDeckPile = ({
  label,
  count,
  faceUpImage,
  flipped = false,
  shuffling = false,
}: Props) => (
  <div
    className={
      shuffling
        ? "absolute inset-0 motion-safe:animate-six-shuffle"
        : "absolute inset-0"
    }
    role="img"
    aria-label={`${label}: ${count} cartas`}
  >
    <div className="absolute inset-0 translate-x-[3%] translate-y-[3%] rounded-[7%/5%] bg-black/50" />
    <div className="absolute inset-0 overflow-hidden rounded-[7%/5%] ring-1 ring-black/40">
      <Image
        src={faceUpImage ?? CARD_BACK_IMAGE}
        alt=""
        fill
        sizes="(min-width: 1024px) 96px, 14vw"
        className={flipped ? "rotate-180 object-cover" : "object-cover"}
      />
    </div>
    <span className="absolute bottom-[6%] left-1/2 -translate-x-1/2 rounded-full bg-black/75 px-1.5 py-px font-label text-[8px] leading-tight tabular-nums text-white sm:text-[11px]">
      {count}
    </span>
  </div>
);
