import { Metadata } from "next";
import { requireAdminPage } from "@/lib/admin-page-access";

export const metadata: Metadata = {
  title: "Admin Noticias | Souls In Xtinction TCG",
  description:
    "Gestiona las noticias del panel administrativo de Souls In Xtinction TCG.",
};

export default async function Layout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  await requireAdminPage(["admin", "news"]);
  return children;
}
