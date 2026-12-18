import { Geist, Inter_Tight, Space_Mono } from "next/font/google";

export const titleFont = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

// Tipografías del rework: titulares y texto de interfaz.
export const displayFont = Inter_Tight({
  variable: "--font-display",
  subsets: ["latin"],
  display: "swap",
});

// Etiquetas pequeñas; no se precarga porque nunca está en el primer pantallazo crítico.
export const labelFont = Space_Mono({
  variable: "--font-label",
  subsets: ["latin"],
  weight: ["400", "700"],
  display: "swap",
  preload: false,
});
