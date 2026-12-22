import { Suspense } from "react";
import Link from "next/link";
import { IoStatsChartOutline } from "react-icons/io5";
import { auth } from "@/auth";
import { AdminUsersManager } from "@/components/users/admin/AdminUsersManager";
import { isSimulatorCreatorsEnabled } from "@/lib/simulator-access";
import { requireAdminPage } from "@/lib/admin-page-access";

export default async function AdminUsersPage() {
  await requireAdminPage();
  const session = await auth();
  const isAdmin = session?.user?.role === "admin";

  return (
    <section className="space-y-4">
      <Suspense
        fallback={
          <div className="rounded-2xl border border-slate-200 bg-six-surface p-6 text-sm text-six-mut dark:border-tournament-dark-border">
            Cargando usuarios...
          </div>
        }
      >
        <AdminUsersManager
          creatorRoleEnabled={isSimulatorCreatorsEnabled()}
          headerAction={
            isAdmin ? (
              <Link
                href="/admin/usuarios/dashboard"
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-300 px-3 text-sm font-semibold text-six-ink transition-colors hover:bg-six-ink/5 dark:border-tournament-dark-border dark:hover:bg-white/10"
              >
                <IoStatsChartOutline className="h-4 w-4" aria-hidden="true" />
                Ver resumen
              </Link>
            ) : null
          }
        />
      </Suspense>
    </section>
  );
}
