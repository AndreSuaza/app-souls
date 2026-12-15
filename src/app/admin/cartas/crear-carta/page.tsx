import { getAdminCardPropertiesAction } from "@/actions/cards/admin-cards.action";
import { AdminCardForm } from "@/components/cartas/admin/AdminCardForm";
import { requireAdminPage } from "@/lib/admin-page-access";

export default async function CreateAdminCardPage() {
  await requireAdminPage();
  const properties = await getAdminCardPropertiesAction();

  return (
    <AdminCardForm
      mode="create"
      properties={properties}
      cancelHref="/admin/cartas"
    />
  );
}
