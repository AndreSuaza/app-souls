import { getAdminCardPropertiesAction } from "@/actions/cards/admin-cards.action";
import { AdminCardsManager } from "@/components/cartas/admin/AdminCardsManager";
import { requireAdminPage } from "@/lib/admin-page-access";

export default async function AdminCardsPage() {
  await requireAdminPage();
  const properties = await getAdminCardPropertiesAction();

  return <AdminCardsManager properties={properties} />;
}
