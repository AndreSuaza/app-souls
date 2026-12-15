import type { Metadata } from "next";
import { requireAdminPage } from "@/lib/admin-page-access";

export const metadata: Metadata = {
  title: "Admin Usuarios | Souls In Xtinction TCG",
  description:
    "Administracion de usuarios, roles, estados y ajustes manuales de PV.",
};

export default async function AdminUsersLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  await requireAdminPage();
  return children;
}
