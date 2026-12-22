import { Suspense } from "react";
import { AdminBattlePassManager } from "@/components/battle-pass/admin/AdminBattlePassManager";
import { requireAdminPage } from "@/lib/admin-page-access";

export default async function AdminBattlePassPage() {
  await requireAdminPage();
  return (
    <Suspense
      fallback={
        <div className="rounded-2xl border border-slate-200 bg-six-surface p-6 text-sm text-six-mut dark:border-tournament-dark-border">
          Cargando pase de batalla...
        </div>
      }
    >
      <AdminBattlePassManager />
    </Suspense>
  );
}
