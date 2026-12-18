"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import clsx from "clsx";

interface Props {
  children: ReactNode;
  className?: string;
}

// Hace aparecer una sección al llegar a ella. El contenido sale visible del
// servidor y solo se oculta, ya en el navegador, si está por debajo de la
// pantalla: así nada depende de JavaScript para leerse.
export const SixReveal = ({ children, className }: Props) => {
  const ref = useRef<HTMLDivElement | null>(null);
  const [isArmed, setIsArmed] = useState(false);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (element.getBoundingClientRect().top < window.innerHeight) return;

    setIsArmed(true);
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setIsArmed(false);
        observer.disconnect();
      },
      { threshold: 0.12 },
    );
    observer.observe(element);

    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      className={clsx(
        "transition-[opacity,transform] duration-700 ease-[cubic-bezier(.2,.9,.2,1)]",
        isArmed && "translate-y-9 opacity-0",
        className,
      )}
    >
      {children}
    </div>
  );
};
