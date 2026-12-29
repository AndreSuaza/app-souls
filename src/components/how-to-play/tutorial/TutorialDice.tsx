"use client";

import { useState } from "react";
import clsx from "clsx";
import type { BoardSide } from "../board/board-zones";
import { TutorialDie } from "./TutorialDie";

type Props = {
  value: Record<BoardSide, number>;
};

const SECOND_DIE_DELAY_MS = 260;

const DiceSeat = ({
  label,
  winner,
  children,
}: {
  label: string;
  winner: boolean;
  children: React.ReactNode;
}) => (
  <div className="flex items-center gap-2 sm:gap-3">
    <span
      className={clsx(
        "font-label text-[9px] uppercase tracking-[0.08em] transition-colors duration-300 sm:text-xs",
        winner ? "text-six-yel" : "text-white/70",
      )}
    >
      {label}
    </span>
    <div
      className={clsx(
        "rounded-[22%] transition duration-500",
        // El dado ganador se enciende cuando los dos se detienen.
        winner &&
          "scale-110 shadow-[0_0_0_2px_rgb(255_218_145/0.95),0_0_22px_6px_rgb(255_190_80/0.7)]",
      )}
    >
      {children}
    </div>
  </div>
);

// Los dos jugadores lanzan su dado sobre el centro de la mesa. El resultado
// está fijado por el guion: lo que se anima es el lanzamiento.
export const TutorialDice = ({ value }: Props) => {
  const [landed, setLanded] = useState(0);

  const settled = landed >= 2;
  const land = () => setLanded((count) => count + 1);

  return (
    <div
      className="flex items-center gap-5 [--die:1.6rem] sm:gap-12 sm:[--die:2.9rem] lg:[--die:3.4rem]"
      role="img"
      aria-label={`Dados: tú sacas ${value.own}, tu rival saca ${value.rival}`}
    >
      <DiceSeat label="Rival" winner={settled && value.rival > value.own}>
        <TutorialDie
          value={value.rival}
          from={-1}
          delayMs={0}
          onLanded={land}
        />
      </DiceSeat>
      <DiceSeat label="Tú" winner={settled && value.own > value.rival}>
        <TutorialDie
          value={value.own}
          from={1}
          delayMs={SECOND_DIE_DELAY_MS}
          onLanded={land}
        />
      </DiceSeat>
    </div>
  );
};
