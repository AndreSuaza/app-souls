import { AdminMediaHub } from "@/components/media/admin/AdminMediaHub";

interface Props {
  searchParams: Promise<{
    section?: string;
    group?: string;
    cosmeticId?: string;
  }>;
}

export default async function Page({ searchParams }: Props) {
  const { section, group, cosmeticId } = await searchParams;
  const initialView =
    section === "cosmetics" || section === "codes"
      ? section
      : group === "events" || group === "products"
        ? group
        : "news";

  return <AdminMediaHub initialView={initialView} cosmeticId={cosmeticId} />;
}
