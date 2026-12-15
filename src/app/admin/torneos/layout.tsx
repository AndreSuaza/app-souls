import { Metadata } from "next";
import { requireAdminPage } from "@/lib/admin-page-access";

export const metadata: Metadata = {
  title: "Admin Torneos | Souls In Xtinction TCG",
  description:
    "Gestiona torneos, rondas y resultados desde el panel de Souls In Xtinction TCG.",
};

export default async function Layout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  await requireAdminPage(["admin", "store"]);
  return children;
}
