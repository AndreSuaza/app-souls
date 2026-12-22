import { Suspense } from "react";
import { getAdminBattlePassesAction } from "@/actions/battle-pass/admin-battle-pass.action";
import { BattlePassPlayerProgressPage } from "@/components/battle-pass/admin/BattlePassPlayerProgressPage";
import { requireAdminPage } from "@/lib/admin-page-access";

export default async function BattlePassPlayerProgressRoute() {
  await requireAdminPage();
  const passes = await getAdminBattlePassesAction();

  return (
    <Suspense fallback={null}>
      <BattlePassPlayerProgressPage initialPasses={passes} />
    </Suspense>
  );
}
