import { getAdminSimulatorDashboardAction } from "@/actions/admin/dashboard-analytics.action";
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
import { adminCardClass } from "@/components/admin/ui/admin-styles";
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

export default async function SimulatorDashboardPage({
  searchParams,
}: PageProps) {
  await requireAdminPage();
  const params = await searchParams;
  const data = await getAdminSimulatorDashboardAction({
    preset: value(params.preset) as "7" | "30" | "90" | "custom" | undefined,
    from: value(params.from),
    to: value(params.to),
    mode: value(params.mode),
    matchMode: value(params.matchMode),
    simulatorStatus: value(params.simulatorStatus),
  });

  return (
    <div className="space-y-6">
      <AdminDashboardHeader
        title="Resumen del simulador"
        description="Partidas, concurrencia y duración, sin exponer datos privados."
      >
        <AdminDashboardLink href="/admin/simulador/administracion">
          Administrar el simulador
        </AdminDashboardLink>
      </AdminDashboardHeader>

      <AdminDashboardToolbar
        kind="simulator"
        exportName="simulador"
        exportSections={
          data.available
            ? [
                kpiExportSection(data.kpis),
                seriesExportSection(
                  "Partidas",
                  "Partidas",
                  data.matchesSeries,
                ),
                seriesExportSection(
                  "Concurrencia",
                  "Jugadores",
                  data.concurrencySeries,
                ),
                seriesExportSection(
                  "Duración promedio",
                  "Minutos",
                  data.durationSeries,
                ),
                breakdownExportSection(
                  "Finalización por modalidad",
                  "Modalidad",
                  "Finalización %",
                  data.completionByMode,
                ),
                breakdownExportSection(
                  "Duración por modalidad",
                  "Modalidad",
                  "Minutos",
                  data.durationByMode,
                ),
              ]
            : []
        }
      />

      {!data.available ? (
        <section
          role="status"
          className={`${adminCardClass} flex items-start gap-3 p-5 sm:p-6`}
        >
          <span
            aria-hidden="true"
            className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full bg-amber-500"
          />
          <div>
            <h2 className="text-base font-bold text-six-ink">
              El simulador no respondió
            </h2>
            <p className="mt-1 text-sm text-six-mut">
              {data.error ?? "El reporte no está disponible."} El resto del
              panel sigue funcionando.
            </p>
          </div>
        </section>
      ) : (
        <>
          <AdminDashboardKpis items={data.kpis} />

          <div className="grid gap-4 sm:gap-6 lg:grid-cols-2">
            <DashboardChartCard
              title="Partidas"
              subtitle="Sesiones iniciadas por día"
              chartClassName="h-72"
            >
              <DashboardLineChart data={data.matchesSeries} name="Partidas" />
            </DashboardChartCard>
            <DashboardChartCard
              title="Concurrencia"
              subtitle="Jugadores registrados en sesiones, por día"
              chartClassName="h-72"
            >
              <DashboardLineChart
                data={data.concurrencySeries}
                name="Jugadores"
                bucket="average"
                series={3}
              />
            </DashboardChartCard>
          </div>

          <div className="grid gap-4 sm:gap-6 lg:grid-cols-3">
            <DashboardChartCard
              title="Duración promedio"
              subtitle="Minutos desde el inicio hasta el final"
            >
              <DashboardLineChart
                data={data.durationSeries}
                name="Minutos"
                bucket="average"
                series={2}
                allowDecimals
                showHoursEquivalent
              />
            </DashboardChartCard>
            <DashboardChartCard
              title="Finalización por modalidad"
              subtitle="Porcentaje de partidas completadas"
            >
              <DashboardBarChart
                data={data.completionByMode}
                name="Finalización %"
              />
            </DashboardChartCard>
            <DashboardChartCard
              title="Duración por modalidad"
              subtitle="Minutos promedio"
            >
              <DashboardBarChart
                data={data.durationByMode}
                name="Minutos"
                series={2}
                showHoursEquivalent
              />
            </DashboardChartCard>
          </div>

          <DashboardChartCard
            title="Usuarios que silenciaron el sonido"
            subtitle="Usuarios con sesión que activaron el silencio global, por día"
          >
            <DashboardLineChart
              data={data.audioMutedUsersSeries}
              name="Usuarios"
              series={7}
            />
          </DashboardChartCard>
        </>
      )}
    </div>
  );
}
