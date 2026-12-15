import { AdminCardImagesBulkUpdate } from "@/components/cartas/admin/AdminCardImagesBulkUpdate";
import { requireAdminPage } from "@/lib/admin-page-access";

export default async function AdminCardImagesBulkUpdatePage() {
  await requireAdminPage();
  return <AdminCardImagesBulkUpdate />;
}
