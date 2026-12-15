import { AdminCardNumbering } from "@/components/cartas/admin/AdminCardNumbering";
import { requireAdminPage } from "@/lib/admin-page-access";

export default async function AdminCardNumberingPage() {
  await requireAdminPage();
  return <AdminCardNumbering />;
}
