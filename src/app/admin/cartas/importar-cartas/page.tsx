import { AdminCardsExcelImport } from "@/components/cartas/admin/AdminCardsExcelImport";
import { requireAdminPage } from "@/lib/admin-page-access";

export default async function AdminCardsImportPage() {
  await requireAdminPage();
  return <AdminCardsExcelImport />;
}
