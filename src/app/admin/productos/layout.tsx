import { Metadata } from "next";
import { requireAdminPage } from "@/lib/admin-page-access";

export const metadata: Metadata = {
  title: "Admin Productos | Souls In Xtinction TCG",
  description:
    "Administra el catalogo de productos desde el panel de Souls In Xtinction TCG.",
};

export default async function Layout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  await requireAdminPage();
  return children;
}
