import type { Metadata } from "next";
import { requireAdminPage } from "@/lib/admin-page-access";

export const metadata: Metadata = {
  title: "Eventos | Admin Souls In Xtinction TCG",
  description:
    "Gestiona el calendario de eventos de Souls In Xtinction TCG.",
};

export default async function AdminEventsLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  await requireAdminPage();
  return children;
}
