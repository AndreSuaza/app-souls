import Link from "next/link";
import { IoAddOutline } from "react-icons/io5";
import { getAdminDashboardAction } from "@/actions/admin/dashboard-analytics.action";
import {
  DashboardBarChart,
  DashboardChartCard,
  DashboardDonutChart,
  DashboardLineChart,
  DashboardRadialChart,
} from "@/components/admin/dashboard/AdminDashboardCharts";
import {
  AdminDashboardKpis,
  AdminDashboardPeriod,
  AdminDashboardToolbar,
} from "@/components/admin/dashboard/AdminDashboardShell";
import {
  AdminHomeRecents,
  AdminHomeSearch,
} from "@/components/admin/shell/AdminHomeShortcuts";
import {
  adminCardClass,
  adminEyebrowClass,
} from "@/components/admin/ui/admin-styles";
import { requireAdminPage } from "@/lib/admin-page-access";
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

const CREATE_LINKS = [
  { label: "Crear torneo", href: "/admin/torneos/crear-torneo" },
  { label: "Crear carta", href: "/admin/cartas/crear-carta" },
  { label: "Crear noticia", href: "/admin/noticias/crear-noticia" },
  { label: "Crear producto", href: "/admin/productos/crear-producto" },
];

const STORE_COLUMNS = [
  { key: "store", label: "Tienda" },
  { key: "tournaments", label: "Torneos" },
  { key: "uniquePlayers", label: "Jugadores únicos" },
  { key: "averagePlayers", label: "Promedio por torneo" },
];

// Las alertas llegan sin destino; el simulador es la única que no va a torneos.
const alertHref = (title: string) =>
  title.toLowerCase().includes("simulador")
    ? "/admin/simulador/dashboard"
    : "/admin/torneos";

const alertDotClass = {
  critical: "bg-rose-600",
  warning: "bg-amber-500",
  info: "bg-sky-500",
};

// Las tarjetas bajas muestran como mucho cinco filas.
const topFive = (rows: Array<{ name: string; value: number }>) =>
  [...rows].sort((left, right) => right.value - left.value).slice(0, 5);

const columnClass = `${adminCardClass} min-w-0 p-5`;
const CHART_HEIGHT = "h-48";
// Rejilla de tres columnas (seis medias): las gráficas ocupan dos y las
// circulares una, alternando de lado en cada fila. La última fila reparte el
// ancho entre dos gráficas.
const WIDE = "sm:col-span-2 xl:col-span-4";
const HALF = "sm:col-span-2 xl:col-span-3";
const ROUND = "xl:col-span-2";

export default async function AdminHomePage({ searchParams }: PageProps) {
  await requireAdminPage();
  const params = await searchParams;
  const data = await getAdminDashboardAction({
    preset: value(params.preset) as "7" | "30" | "90" | "custom" | undefined,
    from: value(params.from),
    to: value(params.to),
  });
  const topStores = topFive(data.uniquePlayersByStore);
  const topSources = topFive(data.activityBySource);

  return (
    <div className="space-y-8">
      <section className="flex flex-col gap-8 pt-2 sm:pt-6">
        <div className="flex flex-col items-center gap-5">
          <h1 className="text-center text-3xl font-bold tracking-tight text-six-ink sm:text-[40px] sm:leading-tight">
            Retoma donde quedaste.
          </h1>
          <AdminHomeSearch />
        </div>

        <div className="grid gap-4 sm:gap-6 md:grid-cols-3">
          <section className={columnClass}>
            <h2 className={adminEyebrowClass}>Alertas operativas</h2>
            {data.alerts.length === 0 ? (
              <p className="mt-4 text-sm text-six-mut">
                No hay alertas activas.
              </p>
            ) : (
              <ul className="mt-2">
                {data.alerts.map((alert) => (
                  <li key={alert.title}>
                    <Link
                      href={alertHref(alert.title)}
                      className="-mx-2 flex min-h-[56px] items-start gap-3 rounded-xl px-2 py-2.5 text-sm transition-colors hover:bg-six-ink/5 dark:hover:bg-white/5"
                    >
                      <span
                        aria-hidden="true"
                        className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${alertDotClass[alert.severity]}`}
                      />
                      <span className="min-w-0">
                        <span className="block font-semibold text-six-ink">
                          {alert.title}
                        </span>
                        <span className="block text-[13px] text-six-mut">
                          {alert.description}
                        </span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className={columnClass}>
            <h2 className={adminEyebrowClass}>Recientes</h2>
            <AdminHomeRecents />
          </section>

          <section className={columnClass}>
            <h2 className={adminEyebrowClass}>Crear</h2>
            <ul className="mt-2">
              {CREATE_LINKS.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="-mx-2 flex min-h-11 items-center gap-2.5 rounded-xl px-2 text-sm font-semibold text-six-ink transition-colors hover:bg-six-vio/10 hover:text-six-vio dark:hover:text-purple-300"
                  >
                    <IoAddOutline size={18} aria-hidden="true" />
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </section>

      <section className="space-y-3 sm:space-y-4">
        <header className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <h2 className="text-xl font-bold tracking-tight text-six-ink sm:text-2xl">
              Actividad general
            </h2>
            <AdminDashboardPeriod period={data.period} />
          </div>
          <AdminDashboardToolbar
            className="lg:shrink-0 lg:flex-nowrap"
            exportName="actividad-general"
            exportSections={[
              kpiExportSection(data.kpis),
              seriesExportSection(
                "Usuarios nuevos",
                "Usuarios nuevos",
                data.usersSeries,
              ),
              seriesExportSection(
                "Partidas del simulador",
                "Partidas",
                data.simulatorSeries,
              ),
              breakdownExportSection(
                "Torneos por estado",
                "Estado",
                "Torneos",
                data.tournamentsByStatus,
              ),
              breakdownExportSection(
                "Usuarios activos",
                "Tipo",
                "Usuarios",
                data.activeUsersSplit,
              ),
              breakdownExportSection(
                "Inscripciones por día de la semana",
                "Día",
                "Inscripciones",
                data.weekdayEntries,
              ),
              breakdownExportSection(
                "Usuarios activos por actividad",
                "Actividad",
                "Usuarios",
                data.activityBySource,
              ),
              breakdownExportSection(
                "Tasas clave",
                "Tasa",
                "Porcentaje",
                data.rates,
              ),
              tableExportSection("Tiendas", STORE_COLUMNS, data.storeRanking),
            ]}
          />
        </header>

        <AdminDashboardKpis items={data.kpis} />

        <div className="grid gap-3 sm:grid-cols-2 sm:gap-4 xl:grid-cols-6">
          <DashboardChartCard
            order={0}
            className={WIDE}
            title="Usuarios nuevos"
            subtitle="Registros por día frente al periodo anterior"
            chartClassName={CHART_HEIGHT}
          >
            <DashboardLineChart
              data={data.usersSeries}
              name="Usuarios nuevos"
            />
          </DashboardChartCard>

          <DashboardChartCard
            order={1}
            className={ROUND}
            title="Torneos por estado"
            subtitle="Creados en el periodo"
            chartClassName={CHART_HEIGHT}
          >
            <DashboardDonutChart
              data={data.tournamentsByStatus}
              totalLabel="Torneos"
              semanticColors
              compact
            />
          </DashboardChartCard>

          <DashboardChartCard
            order={2}
            className={ROUND}
            title="Tasas clave"
            subtitle="Retención y porcentaje finalizado"
            chartClassName={CHART_HEIGHT}
          >
            <DashboardRadialChart data={data.rates} />
          </DashboardChartCard>

          <DashboardChartCard
            order={3}
            className={WIDE}
            title="Partidas del simulador"
            subtitle={
              data.simulatorAvailable
                ? "Partidas registradas por día"
                : "El simulador no respondió"
            }
            chartClassName={CHART_HEIGHT}
          >
            <DashboardLineChart
              data={data.simulatorSeries}
              name="Partidas"
              series={3}
            />
          </DashboardChartCard>

          <DashboardChartCard
            order={4}
            className={WIDE}
            title="Inscripciones por día"
            subtitle="Inscripciones a torneos según el día de la semana"
            chartClassName={CHART_HEIGHT}
          >
            <DashboardBarChart
              data={data.weekdayEntries}
              name="Inscripciones"
              series={2}
            />
          </DashboardChartCard>

          <DashboardChartCard
            order={5}
            className={ROUND}
            title="Usuarios activos"
            subtitle="Recurrentes y nuevos"
            chartClassName={CHART_HEIGHT}
          >
            <DashboardDonutChart
              data={data.activeUsersSplit}
              totalLabel="Activos"
              compact
            />
          </DashboardChartCard>

          <DashboardChartCard
            order={6}
            className={HALF}
            title="Jugadores por tienda"
            subtitle="Jugadores únicos en las cinco tiendas más activas"
            chartClassName={CHART_HEIGHT}
          >
            <DashboardBarChart
              data={topStores}
              name="Jugadores únicos"
              layout="rows"
            />
          </DashboardChartCard>

          <DashboardChartCard
            order={7}
            className={HALF}
            title="Qué usan los jugadores"
            subtitle="Usuarios únicos por tipo de actividad"
            chartClassName={CHART_HEIGHT}
          >
            <DashboardBarChart
              data={topSources}
              name="Usuarios"
              layout="rows"
              series={3}
            />
          </DashboardChartCard>
        </div>
      </section>
    </div>
  );
}
