import { redirect } from "next/navigation";
import { requireAdminPage } from "@/lib/admin-page-access";

export default async function Page() {
  await requireAdminPage();
  // La administración de tienda queda oculta temporalmente; se conserva
  // AdminStoreManager para reactivar esta ruta en el futuro.
  redirect("/admin");
}
