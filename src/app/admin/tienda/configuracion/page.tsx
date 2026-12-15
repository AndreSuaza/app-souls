import { redirect } from "next/navigation";
import { requireAdminPage } from "@/lib/admin-page-access";

export default async function Page() {
  await requireAdminPage();
  // Ruta reservada para una futura reactivación de configuración de tienda.
  redirect("/admin");
}
