import { redirect } from "next/navigation";
import { ResetPasswordForm } from "@/components/auth/ResetPasswordForm";
import { AuthShell } from "@/components/auth/AuthShell";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Restablecer contraseña | Souls In Xtinction TCG",
  description:
    "Cambia la contraseña de tu cuenta de Souls In Xtinction TCG de forma segura. Completa el formulario y recupera el acceso para seguir jugando y gestionando tus mazos.",
  keywords: [
    "Souls In Xtinction",
    "restablecer contraseña",
    "cambiar contraseña",
    "TCG",
    "cuenta",
  ],
  alternates: {
    canonical: "https://soulsinxtinction.com/auth/reset-password",
  },
  openGraph: {
    title: "Restablecer contraseña | Souls In Xtinction TCG",
    description:
      "Cambia la contraseña de tu cuenta de Souls In Xtinction TCG de forma segura. Completa el formulario y recupera el acceso para seguir jugando y gestionando tus mazos.",
    url: "https://soulsinxtinction.com/auth/reset-password",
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

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token } = await searchParams;

  if (!token) {
    redirect("/auth/login");
  }

  return (
    <AuthShell
      title="Cambiar contraseña"
      tag="Acceso"
      description="Elige una contraseña nueva para tu cuenta."
    >
      <ResetPasswordForm token={token} />
    </AuthShell>
  );
}
