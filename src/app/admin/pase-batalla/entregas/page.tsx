import { Suspense } from "react";
import { getAdminBattlePassesAction } from "@/actions/battle-pass/admin-battle-pass.action";
import { BattlePassDeliveriesPage } from "@/components/battle-pass/admin/BattlePassDeliveriesPage";
import { requireAdminPage } from "@/lib/admin-page-access";

export default async function BattlePassDeliveriesRoute() {
  await requireAdminPage();
  const passes = await getAdminBattlePassesAction();

  return (
    <Suspense fallback={null}>
      <BattlePassDeliveriesPage initialPasses={passes} />
    </Suspense>
  );
}
