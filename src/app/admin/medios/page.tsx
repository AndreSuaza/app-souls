import { AdminMediaHub } from "@/components/media/admin/AdminMediaHub";
import { requireAdminPage } from "@/lib/admin-page-access";

interface Props {
  searchParams: Promise<{
    section?: string;
    group?: string;
  }>;
}

export default async function Page({ searchParams }: Props) {
  await requireAdminPage();
  const { section, group } = await searchParams;
  const initialView =
    section === "cosmetics"
      ? "cosmetics"
      : group === "events" || group === "products"
        ? group
        : "news";

  return <AdminMediaHub initialView={initialView} />;
}
