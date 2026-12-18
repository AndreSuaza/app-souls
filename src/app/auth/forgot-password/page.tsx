import { ForgotPasswordForm } from "@/components/auth/ForgotPasswordForm";
import { AuthShell } from "@/components/auth/AuthShell";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Recuperar contraseña | Souls In Xtinction TCG",
  description:
    "Solicita el restablecimiento de tu contraseña en Souls In Xtinction TCG. Te enviaremos un enlace seguro para recuperar el acceso y seguir jugando sin perder tu progreso.",
  keywords: [
    "Souls In Xtinction",
    "recuperar contraseña",
    "restablecer",
    "TCG",
    "cuenta",
  ],
  alternates: {
    canonical: "https://soulsinxtinction.com/auth/forgot-password",
  },
  openGraph: {
    title: "Recuperar contraseña | Souls In Xtinction TCG",
    description:
      "Solicita el restablecimiento de tu contraseña en Souls In Xtinction TCG. Te enviaremos un enlace seguro para recuperar el acceso y seguir jugando sin perder tu progreso.",
    url: "https://soulsinxtinction.com/auth/forgot-password",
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

export default function ForgotPasswordPage() {
  return (
    <AuthShell
      title="Recuperar contraseña"
      tag="Acceso"
      description="Escribe tu correo y te enviamos un enlace para crear una contraseña nueva."
    >
      <ForgotPasswordForm />
    </AuthShell>
  );
}
