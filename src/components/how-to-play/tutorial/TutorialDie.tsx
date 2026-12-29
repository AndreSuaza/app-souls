"use client";

import { useEffect, useRef, type CSSProperties } from "react";

type Props = {
  // Cara que queda hacia arriba al detenerse.
  value: number;
  // Lado desde el que entra volando: -1 izquierda, 1 derecha.
  from: -1 | 1;
  // Retraso del lanzamiento, para que los dos dados no caigan a la vez.
  delayMs: number;
  onLanded: () => void;
};

export const DIE_ROLL_MS = 1500;

// Giro del cubo que deja cada cara mirando al frente. Caras opuestas suman 7.
const FACE_ROTATION: Record<number, { x: number; y: number }> = {
  1: { x: 0, y: 0 },
  2: { x: 0, y: -90 },
  3: { x: -90, y: 0 },
  4: { x: 90, y: 0 },
  5: { x: 0, y: 90 },
  6: { x: 0, y: 180 },
};

// Dónde va cada cara del cubo antes de girarlo.
const FACE_PLACEMENT: Record<number, string> = {
  1: "rotateY(0deg)",
  2: "rotateY(90deg)",
  3: "rotateX(90deg)",
  4: "rotateX(-90deg)",
  5: "rotateY(-90deg)",
  6: "rotateY(180deg)",
};

// Celdas de una rejilla 3×3 que llevan punto en cada cara.
const PIPS: Record<number, number[]> = {
  1: [4],
  2: [0, 8],
  3: [0, 4, 8],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
};

const half = "calc(var(--die) / 2)";

// Dado en 3D: un cubo real con sus seis caras, que entra girando, bota dos
// veces y se queda quieto mostrando el número pedido.
export const TutorialDie = ({ value, from, delayMs, onLanded }: Props) => {
  const flightRef = useRef<HTMLDivElement | null>(null);
  const cubeRef = useRef<HTMLDivElement | null>(null);
  const shadowRef = useRef<HTMLDivElement | null>(null);
  const landedRef = useRef(onLanded);
  landedRef.current = onLanded;

  const rest = FACE_ROTATION[value];
  const restTransform = `rotateX(${rest.x}deg) rotateY(${rest.y}deg)`;

  useEffect(() => {
    const flight = flightRef.current;
    const cube = cubeRef.current;
    const shadow = shadowRef.current;
    if (!flight || !cube || !shadow) return;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      landedRef.current();
      return;
    }

    const timing = {
      duration: DIE_ROLL_MS,
      delay: delayMs,
      fill: "both" as const,
    };
    const reach = from * 170;

    // Trayectoria: entra en arco desde un lado y bota dos veces, cada bote
    // más bajo y más corto que el anterior.
    const flightAnimation = flight.animate(
      [
        {
          transform: `translate(${reach}%, -420%)`,
          easing: "cubic-bezier(.45,0,.9,.55)",
        },
        {
          transform: `translate(${reach * 0.32}%, 0%)`,
          offset: 0.42,
          easing: "cubic-bezier(.2,.7,.5,1)",
        },
        {
          transform: `translate(${reach * 0.16}%, -95%)`,
          offset: 0.6,
          easing: "cubic-bezier(.5,0,.9,.6)",
        },
        {
          transform: `translate(${reach * 0.06}%, 0%)`,
          offset: 0.76,
          easing: "cubic-bezier(.2,.7,.5,1)",
        },
        {
          transform: "translate(0%, -26%)",
          offset: 0.87,
          easing: "cubic-bezier(.5,0,.9,.6)",
        },
        { transform: "translate(0%, 0%)" },
      ],
      timing,
    );

    // El cubo gira varias vueltas y frena hasta quedar en su cara.
    const cubeAnimation = cube.animate(
      [
        {
          transform: `rotateX(${rest.x + 900}deg) rotateY(${rest.y - from * 1080}deg) rotateZ(${from * 220}deg)`,
        },
        {
          transform: `rotateX(${rest.x + 28}deg) rotateY(${rest.y - from * 34}deg) rotateZ(${from * 10}deg)`,
          offset: 0.76,
        },
        {
          transform: `rotateX(${rest.x - 8}deg) rotateY(${rest.y + from * 8}deg) rotateZ(0deg)`,
          offset: 0.9,
        },
        { transform: `${restTransform} rotateZ(0deg)` },
      ],
      { ...timing, easing: "cubic-bezier(.2,.75,.3,1)" },
    );

    // La sombra crece cuando el dado está cerca de la mesa.
    const shadowAnimation = shadow.animate(
      [
        { opacity: 0, transform: `translateX(${reach}%) scale(.4)` },
        {
          opacity: 0.55,
          transform: `translateX(${reach * 0.32}%) scale(1)`,
          offset: 0.42,
        },
        {
          opacity: 0.3,
          transform: `translateX(${reach * 0.16}%) scale(.72)`,
          offset: 0.6,
        },
        {
          opacity: 0.55,
          transform: `translateX(${reach * 0.06}%) scale(1)`,
          offset: 0.76,
        },
        { opacity: 0.45, transform: "translateX(0%) scale(.9)", offset: 0.87 },
        { opacity: 0.55, transform: "translateX(0%) scale(1)" },
      ],
      timing,
    );

    let cancelled = false;
    flightAnimation.finished
      .then(() => {
        if (!cancelled) landedRef.current();
      })
      .catch(() => undefined);

    return () => {
      cancelled = true;
      flightAnimation.cancel();
      cubeAnimation.cancel();
      shadowAnimation.cancel();
    };
  }, [delayMs, from, rest.x, rest.y, restTransform]);

  return (
    <div
      className="relative h-[var(--die)] w-[var(--die)]"
      style={{ perspective: "calc(var(--die) * 7)" }}
    >
      <div
        ref={shadowRef}
        aria-hidden="true"
        className="absolute -bottom-[18%] left-[5%] h-[26%] w-[90%] rounded-[50%] bg-black/70 blur-[3px]"
      />
      <div ref={flightRef} className="h-full w-full">
        <div
          ref={cubeRef}
          className="relative h-full w-full"
          style={{ transformStyle: "preserve-3d", transform: restTransform }}
        >
          {[1, 2, 3, 4, 5, 6].map((face) => (
            <div
              key={face}
              className="absolute inset-0 grid grid-cols-3 grid-rows-3 gap-[6%] rounded-[16%] border border-black/15 bg-[linear-gradient(145deg,#ffffff,#e4dcf2)] p-[14%] shadow-[inset_0_0_0_1px_rgb(255_255_255/0.6),inset_0_-3px_6px_rgb(26_7_48/0.18)]"
              style={
                {
                  transform: `${FACE_PLACEMENT[face]} translateZ(${half})`,
                  backfaceVisibility: "hidden",
                } as CSSProperties
              }
            >
              {Array.from({ length: 9 }, (_, cell) => (
                <span
                  key={cell}
                  className={
                    PIPS[face].includes(cell)
                      ? "rounded-full bg-six-night shadow-[inset_0_1px_1px_rgb(0_0_0/0.6)]"
                      : undefined
                  }
                />
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
