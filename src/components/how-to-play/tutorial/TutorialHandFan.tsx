import Image from "next/image";
import clsx from "clsx";
import { IoCaretDown } from "react-icons/io5";
import { toAssetStorageUrl } from "@/utils/asset-path";
import { TUTORIAL_CARDS, type TutorialCardKey } from "./tutorial-cards";
import type { CardState } from "./tutorial-types";

type Props = {
  cards: CardState[];
  // Carta de la que habla el paso: se levanta sobre las demás.
  focus?: TutorialCardKey;
  // Cartas elegidas (por ejemplo para devolverlas al mazo) y su rótulo.
  select?: { cards: TutorialCardKey[]; label: string };
};

// Grados que se abre cada carta respecto a su vecina y cuánto baja hacia los
// extremos, para que el conjunto dibuje un arco como una mano real.
const SPREAD_DEG = 7;
const DROP_PX = 5;

// La mano como un abanico de cartas sostenido desde abajo. Solo aparece en
// los pasos que hablan de ella; no es una zona del tablero.
export const TutorialHandFan = ({ cards, focus, select }: Props) => {
  const middle = (cards.length - 1) / 2;

  return (
    <div
      data-zone="own:hand"
      role="group"
      aria-label={`Tu mano: ${cards.length} cartas`}
      // En móvil ocupa su propia franja bajo el tablero; desde tablet se
      // superpone al borde inferior de la mesa.
      className="pointer-events-none relative z-[25] flex h-24 items-end justify-center overflow-hidden sm:absolute sm:inset-x-0 sm:bottom-0 sm:h-0 sm:overflow-visible"
    >
      {/* Resplandor bajo el abanico: separa la mano de la mesa. */}
      <div
        aria-hidden="true"
        className="absolute bottom-0 left-1/2 h-28 w-[min(92%,34rem)] -translate-x-1/2 bg-[radial-gradient(ellipse_at_bottom,rgb(116_34_255/0.55),transparent_68%)]"
      />
      <ul className="relative flex translate-y-[4%] items-end justify-center">
        {cards.map((card, index) => {
          const offset = index - middle;
          const definition = TUTORIAL_CARDS[card.card];
          const isSelected = Boolean(select?.cards.includes(card.card));
          const isFocus = card.card === focus || isSelected;

          return (
            <li
              key={card.id}
              className="group pointer-events-auto relative -mx-[0.8rem] first:ml-0 last:mr-0 sm:-mx-[1.1rem] lg:-mx-[1.3rem]"
              style={{ zIndex: isFocus ? 50 : index }}
            >
              {/* La inclinación va en un envoltorio y el vuelo de la carta
                  en el interior, para que animar no deshaga el abanico. */}
              <div
                className="relative origin-bottom transition-transform duration-300 ease-out group-hover:z-50"
                style={{
                  transform: `rotate(${offset * SPREAD_DEG}deg) translateY(${
                    offset * offset * DROP_PX
                  }px)`,
                }}
              >
                {/* Flecha sobre la carta elegida, igual que en las zonas. */}
                {isSelected ? (
                  <IoCaretDown
                    aria-hidden="true"
                    className="pointer-events-none absolute bottom-[124%] left-1/2 hidden h-7 w-7 -translate-x-1/2 text-six-yel drop-shadow-[0_1px_3px_rgb(0_0_0/0.8)] motion-safe:animate-bounce sm:block"
                  />
                ) : null}
                <div
                  data-flip-id={card.id}
                  data-flip-from={card.from}
                  className={clsx(
                    "relative aspect-[5/7] w-[3.2rem] overflow-hidden rounded-[7%/5%] transition duration-300 ease-out sm:w-[5.25rem] lg:w-[6.75rem]",
                    "group-hover:-translate-y-[22%]",
                    // Las sombras se excluyen entre sí: dos clases de sombra a
                    // la vez dejan ganar a la que salga última en el CSS.
                    !isFocus &&
                      "shadow-[0_10px_24px_rgb(0_0_0/0.6)] ring-1 ring-black/50 group-hover:shadow-[0_22px_40px_rgb(0_0_0/0.7)]",
                    // Mismo borde dorado con el que se señalan zonas y mazos.
                    isFocus &&
                      "-translate-y-[22%] shadow-[0_0_0_3px_rgb(255_210_60),0_0_22px_6px_rgb(255_190_80/0.7)]",
                  )}
                >
                  <Image
                    src={toAssetStorageUrl(definition.image)}
                    alt={definition.name}
                    fill
                    sizes="(min-width: 1024px) 160px, 120px"
                    className="object-cover"
                  />
                  {isSelected ? (
                    <span className="sr-only">{select?.label}</span>
                  ) : null}
                  {/* Brillo suave, como una carta enfundada bajo la luz. */}
                  <span
                    aria-hidden="true"
                    className="absolute inset-0 bg-[linear-gradient(120deg,rgb(255_255_255/0.16),transparent_38%)]"
                  />
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
};
