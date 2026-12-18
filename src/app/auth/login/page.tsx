import { LoginForm } from "@/components/auth/LoginForm";
import { AuthShell } from "@/components/auth/AuthShell";
import { Metadata } from "next";

interface Props {
  searchParams: Promise<{
    verified: string;
    error?: string;
    callbackUrl?: string;
  }>;
}

export const metadata: Metadata = {
  title: "Iniciar sesión | Souls In Xtinction TCG",
  description:
    "Accede a tu cuenta de Souls In Xtinction TCG para gestionar tu perfil, mazos y participaciones en torneos. Inicia sesión de forma segura y continua tu progreso en el juego.",
  keywords: [
    "Souls In Xtinction",
    "login",
    "iniciar sesión",
    "TCG",
    "mazos",
    "torneos",
  ],
  alternates: {
    canonical: "https://soulsinxtinction.com/auth/login",
  },
  openGraph: {
    title: "Iniciar sesión | Souls In Xtinction TCG",
    description:
      "Accede a tu cuenta de Souls In Xtinction TCG para gestionar tu perfil, mazos y participaciones en torneos. Inicia sesión de forma segura y continua tu progreso en el juego.",
    url: "https://soulsinxtinction.com/auth/login",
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

export default async function LogInPage({ searchParams }: Props) {
  const { verified, callbackUrl, error } = await searchParams;
  const isVerified = verified === "true";

  return (
    <AuthShell
      title="Iniciar sesión"
      tag="Bienvenido de vuelta"
      description="Entra para guardar tus mazos, inscribirte a torneos y avanzar en el pase de batalla."
    >
      <LoginForm
        authError={error}
        isVerified={isVerified}
        callbackUrl={callbackUrl}
      />
    </AuthShell>
  );
}
