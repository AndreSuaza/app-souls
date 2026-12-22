import {
  getAdminDashboardOptionsAction,
  getAdminUserDashboardAction,
} from "@/actions/admin/dashboard-analytics.action";
import {
  DashboardBarChart,
  DashboardChartCard,
  DashboardDonutChart,
  DashboardLineChart,
  DashboardSplitBar,
} from "@/components/admin/dashboard/AdminDashboardCharts";
import {
  AdminDashboardHeader,
  AdminDashboardKpis,
  AdminDashboardLink,
  AdminDashboardSectionTitle,
  AdminDashboardToolbar,
} from "@/components/admin/dashboard/AdminDashboardShell";
import {
  adminCardClass,
  adminEyebrowClass,
} from "@/components/admin/ui/admin-styles";
import { requireAdminPage } from "@/lib/admin-page-access";
import {
  breakdownExportSection,
  kpiExportSection,
  seriesExportSection,
} from "@/utils/dashboard-export";

type PageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};
const value = (input: string | string[] | undefined) =>
  Array.isArray(input) ? input[0] : input;

const numberFormat = new Intl.NumberFormat("es-CO", {
  maximumFractionDigits: 1,
});

const RetentionStat = ({
  label,
  value: statValue,
  detail,
}: {
  label: string;
  value: string;
  detail: string;
}) => (
  <div className="min-w-0">
    <p className={adminEyebrowClass}>{label}</p>
    <p className="mt-2 text-3xl font-bold leading-none tracking-tight text-six-ink tabular-nums">
      {statValue}
    </p>
    <p className="mt-2 text-xs text-six-mut">{detail}</p>
  </div>
);

export default async function UserDashboardPage({ searchParams }: PageProps) {
  await requireAdminPage();
  const params = await searchParams;
  const [data, stores] = await Promise.all([
    getAdminUserDashboardAction({
      preset: value(params.preset) as "7" | "30" | "90" | "custom" | undefined,
      from: value(params.from),
      to: value(params.to),
      storeId: value(params.storeId),
      role: value(params.role) as
        | "all"
        | "admin"
        | "store"
        | "news"
        | "player"
        | undefined,
      userStatus: value(params.userStatus) as
        | "all"
        | "active"
        | "inactive"
        | "banned"
        | undefined,
    }),
    getAdminDashboardOptionsAction(),
  ]);
  const { retention } = data;

  return (
    <div className="space-y-6">
      <AdminDashboardHeader
        title="Resumen de usuarios"
        description="Crecimiento, participación y retención de la comunidad."
        period={data.period}
      >
        <AdminDashboardLink href="/admin/usuarios">
          Gestionar usuarios
        </AdminDashboardLink>
      </AdminDashboardHeader>

      <AdminDashboardToolbar
        kind="users"
        stores={stores}
        exportName="usuarios"
        exportSections={[
          kpiExportSection(data.kpis),
          seriesExportSection(
            "Registros",
            "Usuarios nuevos",
            data.registrationsSeries,
          ),
          {
            title: "Retención",
            columns: ["Medida", "Valor"],
            rows: [
              ["Activos en el periodo anterior", retention.previousTotal],
              ["Volvieron a estar activos", retention.returning],
              ["No volvieron", retention.lost],
              ["Activos nuevos en el periodo", retention.fresh],
              ["Retención %", retention.retentionRate],
              ["Registrados en el periodo", retention.registered],
              ["Registrados con actividad", retention.activated],
              ["Activación %", retention.activationRate],
              ["Primer torneo en el periodo", retention.tournamentNewcomers],
              ["Ya habían jugado torneos", retention.tournamentReturning],
            ],
          },
          breakdownExportSection(
            "Usuarios por rol",
            "Rol",
            "Usuarios",
            data.roleBreakdown,
          ),
          breakdownExportSection(
            "Usuarios por estado",
            "Estado",
            "Usuarios",
            data.statusBreakdown,
          ),
        ]}
      />

      <AdminDashboardKpis items={data.kpis} />

      <div className="grid gap-4 sm:gap-6 lg:grid-cols-3">
        <DashboardChartCard
          className="lg:col-span-2"
          title="Registros"
          subtitle="Usuarios nuevos por día"
          chartClassName="h-72"
        >
          <DashboardLineChart
            data={data.registrationsSeries}
            name="Usuarios nuevos"
          />
        </DashboardChartCard>
        <DashboardChartCard
          title="Dónde participan"
          subtitle="Usuarios únicos por fuente en el periodo"
          chartClassName="h-72"
        >
          <DashboardBarChart
            data={data.activityBreakdown}
            name="Usuarios"
          />
        </DashboardChartCard>
      </div>

      <AdminDashboardSectionTitle
        title="Retención"
        description="Compara quién estuvo activo en este periodo con quién lo estuvo en el anterior."
      />
      <section className={`${adminCardClass} space-y-8 p-5 sm:p-6`}>
        <div className="grid gap-6 sm:grid-cols-3">
          <RetentionStat
            label="Retención"
            value={`${numberFormat.format(retention.retentionRate)}%`}
            detail={`${numberFormat.format(retention.returning)} de ${numberFormat.format(retention.previousTotal)} activos del periodo anterior volvieron.`}
          />
          <RetentionStat
            label="Activación"
            value={`${numberFormat.format(retention.activationRate)}%`}
            detail={`${numberFormat.format(retention.activated)} de ${numberFormat.format(retention.registered)} registrados en el periodo ya tuvieron actividad.`}
          />
          <RetentionStat
            label="No volvieron"
            value={numberFormat.format(retention.lost)}
            detail="Activos en el periodo anterior sin actividad en este."
          />
        </div>
        <div className="grid gap-8 lg:grid-cols-2">
          <div>
            <h3 className="mb-3 text-sm font-bold text-six-ink">
              Usuarios activos del periodo
            </h3>
            <DashboardSplitBar
              segments={[
                { name: "Recurrentes", value: retention.returning, series: 1 },
                { name: "Nuevos activos", value: retention.fresh, series: 3 },
              ]}
            />
          </div>
          <div>
            <h3 className="mb-3 text-sm font-bold text-six-ink">
              Jugadores de torneos del periodo
            </h3>
            <DashboardSplitBar
              segments={[
                {
                  name: "Ya habían jugado",
                  value: retention.tournamentReturning,
                  series: 1,
                },
                {
                  name: "Primer torneo",
                  value: retention.tournamentNewcomers,
                  series: 3,
                },
              ]}
            />
          </div>
        </div>
      </section>

      <div className="grid gap-4 sm:gap-6 lg:grid-cols-2">
        <DashboardChartCard
          title="Usuarios por rol"
          subtitle="Distribución actual de las cuentas"
          chartClassName="min-h-72"
        >
          <DashboardDonutChart data={data.roleBreakdown} totalLabel="Usuarios" />
        </DashboardChartCard>
        <DashboardChartCard
          title="Usuarios por estado"
          subtitle="Estado actual de las cuentas"
          chartClassName="min-h-72"
        >
          <DashboardDonutChart
            data={data.statusBreakdown}
            totalLabel="Usuarios"
            semanticColors
          />
        </DashboardChartCard>
      </div>
    </div>
  );
}
