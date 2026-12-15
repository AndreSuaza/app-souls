import type { Metadata } from "next";
import { requireAdminPage } from "@/lib/admin-page-access";

export const metadata: Metadata = {
  title: "Admin Cartas | Souls In Xtinction TCG",
  description:
    "Panel de administracion de cartas para importar y registrar cartas en bloque mediante archivos Excel.",
};

export default async function AdminCardsLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  await requireAdminPage();
  return children;
}
