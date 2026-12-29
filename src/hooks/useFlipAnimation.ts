"use client";

import { useLayoutEffect, useRef, type RefObject } from "react";

const DURATION_MS = 620;
// Arranque y frenada suaves: con una curva muy brusca la carta recorre casi
// todo el camino en el primer instante y parece que aparece de golpe.
const EASING = "cubic-bezier(.45,.05,.2,1)";
// Cuánto se levanta la carta a mitad del vuelo, como al cogerla de la mesa.
const LIFT = 1.14;

type Box = { x: number; y: number; width: number; height: number };

type Frame = { originX: number; originY: number; scale: number };

type Stored = {
  screen: Box;
  // Posición dentro de la superficie con cámara, cuando el elemento está en
  // ella. No cambia aunque la cámara se acerque o se aleje.
  local: Box | null;
};

const toBox = (rect: DOMRect): Box => ({
  x: rect.left,
  y: rect.top,
  width: rect.width,
  height: rect.height,
});

const toLocal = (box: Box, frame: Frame): Box => ({
  x: (box.x - frame.originX) / frame.scale,
  y: (box.y - frame.originY) / frame.scale,
  width: box.width / frame.scale,
  height: box.height / frame.scale,
});

const toScreen = (box: Box, frame: Frame): Box => ({
  x: box.x * frame.scale + frame.originX,
  y: box.y * frame.scale + frame.originY,
  width: box.width * frame.scale,
  height: box.height * frame.scale,
});

// Anima el traslado de los elementos marcados con data-flip-id cuando cambian
// de sitio entre dos renders (técnica FLIP). Un elemento nuevo con
// data-flip-from entra desde la zona [data-zone] indicada.
//
// El traslado se muestra también con "reducir movimiento": en el tutorial es
// la información misma (qué carta fue a dónde). En ese caso va sin cambio de
// tamaño y más breve.
//
// Los elementos dentro de [data-camera-surface] se miden en las coordenadas
// de esa superficie, así el traslado sale bien aunque la cámara esté
// acercándose o alejándose en ese mismo paso.
export const useFlipAnimation = (
  containerRef: RefObject<HTMLElement | null>,
  // Cambia en cada paso; con `animate` en false solo se recuerdan posiciones.
  version: unknown,
  animate: boolean,
) => {
  const storedRef = useRef(new Map<string, Stored>());

  useLayoutEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const surface = container.querySelector<HTMLElement>(
      "[data-camera-surface]",
    );
    const surfaceRect = surface?.getBoundingClientRect();
    const frame: Frame | null =
      surface && surfaceRect && surface.offsetWidth > 0
        ? {
            originX: surfaceRect.left,
            originY: surfaceRect.top,
            scale: surfaceRect.width / surface.offsetWidth,
          }
        : null;

    const previous = storedRef.current;
    const next = new Map<string, Stored>();
    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    container
      .querySelectorAll<HTMLElement>("[data-flip-id]")
      .forEach((element) => {
        const id = element.dataset.flipId as string;
        // La posición final se mide sin la animación anterior en curso.
        element.getAnimations().forEach((animation) => animation.cancel());
        const screen = toBox(element.getBoundingClientRect());
        const inSurface = Boolean(frame && surface?.contains(element));
        const local = inSurface && frame ? toLocal(screen, frame) : null;
        next.set(id, { screen, local });
        if (!animate || screen.width === 0) return;

        let origin = previous.get(id);
        if (!origin && element.dataset.flipFrom) {
          const zone = container.querySelector<HTMLElement>(
            `[data-zone="${element.dataset.flipFrom}"]`,
          );
          if (zone) {
            const zoneScreen = toBox(zone.getBoundingClientRect());
            origin = {
              screen: zoneScreen,
              local:
                frame && surface?.contains(zone)
                  ? toLocal(zoneScreen, frame)
                  : null,
            };
          }
        }
        if (!origin || origin.screen.width === 0) return;

        // Origen y destino se comparan en el mismo sistema de coordenadas:
        // el de la superficie si el elemento está en ella, la pantalla si no.
        const from =
          local && frame
            ? (origin.local ?? toLocal(origin.screen, frame))
            : origin.local && frame
              ? toScreen(origin.local, frame)
              : origin.screen;
        const to = local ?? screen;

        const deltaX = from.x + from.width / 2 - (to.x + to.width / 2);
        const deltaY = from.y + from.height / 2 - (to.y + to.height / 2);
        if (Math.abs(deltaX) < 1 && Math.abs(deltaY) < 1) return;

        const scale = reduceMotion
          ? 1
          : Math.max(0.35, Math.min(from.height / to.height, 3));
        element.animate(
          [
            {
              translate: `${deltaX}px ${deltaY}px`,
              scale: `${scale}`,
              zIndex: 30,
            },
            ...(reduceMotion
              ? []
              : [
                  {
                    translate: `${deltaX / 2}px ${deltaY / 2}px`,
                    scale: `${((scale + 1) / 2) * LIFT}`,
                    zIndex: 30,
                  },
                ]),
            { translate: "0px 0px", scale: "1", zIndex: 30 },
          ],
          { duration: reduceMotion ? 360 : DURATION_MS, easing: EASING },
        );
      });

    storedRef.current = next;
  }, [containerRef, version, animate]);
};
