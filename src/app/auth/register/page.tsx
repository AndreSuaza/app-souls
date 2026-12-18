import { RegisterForm } from "@/components/auth/RegisterForm";
import { AuthShell } from "@/components/auth/AuthShell";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Registro de jugador | Souls In Xtinction TCG",
  description:
    "Crea tu cuenta en Souls In Xtinction TCG para coleccionar cartas, construir mazos y participar en torneos. Completa tu registro y accede a herramientas y contenido exclusivo.",
  keywords: [
    "Souls In Xtinction",
    "registro",
    "crear cuenta",
    "TCG",
    "cartas",
    "mazos",
  ],
  alternates: {
    canonical: "https://soulsinxtinction.com/auth/register",
  },
  openGraph: {
    title: "Registro de jugador | Souls In Xtinction TCG",
    description:
      "Crea tu cuenta en Souls In Xtinction TCG para coleccionar cartas, construir mazos y participar en torneos. Completa tu registro y accede a herramientas y contenido exclusivo.",
    url: "https://soulsinxtinction.com/auth/register",
    siteName: "Souls In Xtinction TCG",
    images: [
      {
        url: "https://soulsinxtinction.com/souls-in-xtinction.webp",
        width: 800,
        height: 600,
        alt: "Souls In Xtinction TCG",
      },
    ],
    locale: "es_ES",
    type: "website",
  },
};

export default async function LogInPage() {
  return (
    <AuthShell
      title="Crear una cuenta"
      tag="Registro de jugador"
      description="Tu cuenta es gratis y sirve para la web, los torneos y el simulador."
      wide
    >
      <RegisterForm />
    </AuthShell>
  );
}
