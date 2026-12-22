import { getAdminPvDashboardAction } from "@/actions/admin/dashboard-analytics.action";
import {
  DashboardBarChart,
  DashboardChartCard,
  DashboardLineChart,
} from "@/components/admin/dashboard/AdminDashboardCharts";
import {
  AdminDashboardHeader,
  AdminDashboardKpis,
  AdminDashboardLink,
  AdminDashboardToolbar,
} from "@/components/admin/dashboard/AdminDashboardShell";
import { AdminDashboardTable } from "@/components/admin/dashboard/AdminDashboardTable";
import { requireAdminPage } from "@/lib/admin-page-access";
import { buildNiceIntegerTicks } from "@/logic/admin-dashboard";
import {
  breakdownExportSection,
  kpiExportSection,
  seriesExportSection,
  tableExportSection,
} from "@/utils/dashboard-export";

type PageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};
const value = (input: string | string[] | undefined) =>
  Array.isArray(input) ? input[0] : input;

const ROLE_LABELS: Record<string, string> = {
  player: "Jugador",
  creator: "Creador",
  store: "Tienda",
  news: "Noticias",
  admin: "Admin",
};

const TOP_COLUMNS = [
  { key: "name", label: "Usuario" },
  { key: "role", label: "Rol" },
  { key: "value", label: "PV", numeric: true },
  { key: "share", label: "Del total", numeric: true, suffix: "%" },
];

export default async function PvDashboardPage({ searchParams }: PageProps) {
  await requireAdminPage();
  const params = await searchParams;
  const data = await getAdminPvDashboardAction({
    preset: value(params.preset) as "7" | "30" | "90" | "custom" | undefined,
    from: value(params.from),
    to: value(params.to),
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
  });
  const topPlayersCount = data.topPlayersAverageSeries.at(-1)?.players ?? 0;
  const topRows = data.topUsers.map((user) => ({
    ...user,
    role: ROLE_LABELS[user.role] ?? user.role,
    href: `/perfil/${encodeURIComponent(user.name)}`,
  }));

  return (
    <div className="space-y-6">
      <AdminDashboardHeader
        title="Puntos de victoria"
        description="Distribución, concentración y movimientos de PV."
        period={data.period}
      >
        <AdminDashboardLink href="/admin/usuarios">
          Ajustar PV de un usuario
        </AdminDashboardLink>
      </AdminDashboardHeader>

      <AdminDashboardToolbar
        kind="pv"
        exportName="puntos-de-victoria"
        exportSections={[
          kpiExportSection(data.kpis),
          seriesExportSection(
            "Movimiento neto de PV",
            "PV netos",
            data.movementsSeries,
          ),
          breakdownExportSection(
            "Distribución de saldos",
            "Rango",
            "Usuarios",
            data.distribution,
          ),
          tableExportSection("Mayores saldos", TOP_COLUMNS, topRows),
        ]}
      />

      <AdminDashboardKpis items={data.kpis} />

      <div className="grid gap-4 sm:gap-6 lg:grid-cols-3">
        <DashboardChartCard
          className="lg:col-span-2"
          title="Movimiento neto de PV"
          subtitle="Ajustes manuales y recompensas del pase, por día"
          chartClassName="h-72"
        >
          <DashboardLineChart
            data={data.movementsSeries}
            name="PV netos"
            allowDecimals
          />
        </DashboardChartCard>
        <DashboardChartCard
          title="Distribución de saldos"
          subtitle="Usuarios por rango de saldo actual"
          chartClassName="h-72"
        >
          <DashboardBarChart
            data={data.distribution}
            name="Usuarios"
            layout="rows"
          />
        </DashboardChartCard>
      </div>

      <div className="grid gap-4 sm:gap-6 xl:grid-cols-2">
        <AdminDashboardTable
          title="Mayores saldos"
          subtitle="Los 20 usuarios con más PV y su parte del total"
          columns={TOP_COLUMNS}
          rows={topRows}
          defaultSort="value"
        />
        <DashboardChartCard
          title="Concentración de PV"
          subtitle="Promedio de PV de los X usuarios con mayor saldo: cuanto más rápido cae la curva, más concentrados están los puntos."
          chartClassName="h-80"
        >
          <DashboardLineChart
            data={data.topPlayersAverageSeries}
            name="PV promedio"
            bucket="none"
            series={2}
            secondaryKey="players"
            secondaryName="Usuarios incluidos"
            allowDecimals
            showDots={false}
            xAxisTicks={buildNiceIntegerTicks(topPlayersCount)}
          />
        </DashboardChartCard>
      </div>
    </div>
  );
}
