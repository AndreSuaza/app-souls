import { redirect } from "next/navigation";
import { requireAdminPage } from "@/lib/admin-page-access";

export default async function StoreBattlePassDeliveriesPage() {
  await requireAdminPage();
  // Ruta reservada para una futura reactivación de entregas de tienda.
  redirect("/admin");
}
