import { BattlePassPlayerProgressPage } from "@/components/battle-pass/admin/BattlePassPlayerProgressPage";
import { requireAdminPage } from "@/lib/admin-page-access";

export default async function BattlePassPlayerProgressRoute() {
  await requireAdminPage();
  return <BattlePassPlayerProgressPage />;
}
