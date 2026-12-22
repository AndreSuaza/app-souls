import {
  getAdminDashboardOptionsAction,
  getAdminTournamentDashboardAction,
  getAdminTournamentDashboardOptionsAction,
} from "@/actions/admin/dashboard-analytics.action";
import {
  DashboardBarChart,
  DashboardChartCard,
  DashboardDonutChart,
  DashboardLineChart,
} from "@/components/admin/dashboard/AdminDashboardCharts";
import {
  AdminDashboardHeader,
  AdminDashboardKpis,
  AdminDashboardLink,
  AdminDashboardSectionTitle,
  AdminDashboardToolbar,
} from "@/components/admin/dashboard/AdminDashboardShell";
import { AdminDashboardTable } from "@/components/admin/dashboard/AdminDashboardTable";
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

const dayFormat = new Intl.DateTimeFormat("es-CO", {
  day: "2-digit",
  month: "short",
  year: "numeric",
  timeZone: "America/Bogota",
});

const STORE_COLUMNS = [
  { key: "store", label: "Tienda" },
  { key: "tournaments", label: "Torneos", numeric: true },
  { key: "entries", label: "Inscripciones", numeric: true },
  { key: "uniquePlayers", label: "Jugadores únicos", numeric: true },
  { key: "averagePlayers", label: "Promedio", numeric: true },
  { key: "completion", label: "Finalización", numeric: true, suffix: "%" },
];

const TOURNAMENT_COLUMNS = [
  { key: "title", label: "Torneo" },
  { key: "store", label: "Tienda" },
  { key: "date", label: "Fecha" },
  { key: "status", label: "Estado" },
  { key: "players", label: "Jugadores", numeric: true },
];

const PLAYER_COLUMNS = [
  { key: "nickname", label: "Jugador" },
  { key: "tournaments", label: "Torneos", numeric: true },
  { key: "points", label: "Puntos", numeric: true },
];

export default async function TournamentDashboardPage({
  searchParams,
}: PageProps) {
  // Los datos de este resumen son solo para administradores.
  await requireAdminPage();
  const params = await searchParams;
  const selectedTournament = Boolean(value(params.tournamentId));
  const [data, stores, tournaments] = await Promise.all([
    getAdminTournamentDashboardAction({
      preset: value(params.preset) as "7" | "30" | "90" | "custom" | undefined,
      from: value(params.from),
      to: value(params.to),
      storeId: value(params.storeId),
      tournamentId: value(params.tournamentId),
      format: value(params.format) as
        | "all"
        | "Masters"
        | "Elimination"
        | undefined,
      status: value(params.status) as
        | "all"
        | "pending"
        | "in_progress"
        | "finished"
        | "cancelled"
        | undefined,
    }),
    getAdminDashboardOptionsAction(),
    getAdminTournamentDashboardOptionsAction(),
  ]);
  const tournamentRows = data.biggestTournaments.map((tournament) => ({
    title: tournament.title,
    store: tournament.store,
    date: dayFormat.format(new Date(tournament.date)),
    status: tournament.status,
    players: tournament.players,
    href: `/admin/torneos/${tournament.id}`,
  }));
  const standingRows = data.playersRanking.map((player) => ({
    nickname: player.name,
    points: player.value,
    href: player.href,
  }));

  return (
    <div className="space-y-6">
      <AdminDashboardHeader
        title="Resumen de torneos"
        description="Participación, operación y finalización de los torneos."
        period={data.period}
      >
        <AdminDashboardLink href="/admin/torneos">
          Gestionar torneos
        </AdminDashboardLink>
      </AdminDashboardHeader>

      <AdminDashboardToolbar
        kind="tournaments"
        stores={stores}
        tournaments={tournaments}
        exportName="torneos"
        exportSections={[
          kpiExportSection(data.kpis),
          seriesExportSection("Torneos creados", "Torneos", data.createdSeries),
          breakdownExportSection(
            "Estados",
            "Estado",
            "Torneos",
            data.statusBreakdown,
          ),
          tableExportSection("Tiendas", STORE_COLUMNS, data.storeRanking),
          tableExportSection(
            "Torneos con más jugadores",
            TOURNAMENT_COLUMNS,
            tournamentRows,
          ),
          tableExportSection(
            "Jugadores más activos",
            PLAYER_COLUMNS,
            data.activePlayers,
          ),
        ]}
      />

      <AdminDashboardKpis items={data.kpis} />

      <div className="grid gap-4 sm:gap-6 lg:grid-cols-3">
        <DashboardChartCard
          className="lg:col-span-2"
          title="Torneos creados"
          subtitle="Por día de creación"
          chartClassName="h-72"
        >
          <DashboardLineChart
            data={data.createdSeries}
            name="Torneos"
            secondaryKey="players"
            secondaryName="Inscripciones"
            singleValue={selectedTournament}
          />
        </DashboardChartCard>
        <DashboardChartCard
          title="Estados"
          subtitle="Torneos por estado"
          chartClassName="min-h-72"
        >
          <DashboardDonutChart
            data={data.statusBreakdown}
            totalLabel="Torneos"
            semanticColors
          />
        </DashboardChartCard>
      </div>

      <div className="grid gap-4 sm:gap-6 lg:grid-cols-3">
        <DashboardChartCard
          title="Tamaño promedio"
          subtitle="Inscripciones por torneo, según el día de creación"
        >
          <DashboardLineChart
            data={data.averagePlayersSeries}
            name="Jugadores por torneo"
            bucket="average"
            series={3}
            allowDecimals
            singleValue={selectedTournament}
          />
        </DashboardChartCard>
        <DashboardChartCard
          title="Duración promedio"
          subtitle="Minutos desde la primera ronda hasta el cierre"
        >
          <DashboardLineChart
            data={data.durationSeries}
            name="Minutos"
            bucket="average"
            series={2}
            allowDecimals
            showHoursEquivalent
            singleValue={selectedTournament}
          />
        </DashboardChartCard>
        <DashboardChartCard
          title="Formatos"
          subtitle="Masters y eliminación directa"
        >
          <DashboardBarChart data={data.formatBreakdown} name="Torneos" />
        </DashboardChartCard>
      </div>

      {selectedTournament ? (
        <AdminDashboardTable
          title="Clasificación del torneo"
          subtitle="Jugadores inscritos, ordenados por puntos"
          columns={[
            { key: "nickname", label: "Jugador" },
            { key: "points", label: "Puntos", numeric: true },
          ]}
          rows={standingRows}
          defaultSort="points"
        />
      ) : (
        <>
          <AdminDashboardSectionTitle
            title="Rankings"
            description="Toca un encabezado para ordenar por esa columna."
          />
          <AdminDashboardTable
            title="Tiendas"
            subtitle="Actividad de cada tienda en el periodo"
            columns={STORE_COLUMNS}
            rows={data.storeRanking}
            defaultSort="uniquePlayers"
          />
          <div className="grid gap-4 sm:gap-6 xl:grid-cols-2">
            <AdminDashboardTable
              title="Torneos con más jugadores"
              columns={TOURNAMENT_COLUMNS}
              rows={tournamentRows}
              defaultSort="players"
            />
            <AdminDashboardTable
              title="Jugadores más activos"
              subtitle="Por torneos jugados en el periodo"
              columns={PLAYER_COLUMNS}
              rows={data.activePlayers.map((player) => ({
                ...player,
                href: `/perfil/${encodeURIComponent(player.nickname)}`,
              }))}
              defaultSort="tournaments"
            />
          </div>
        </>
      )}
    </div>
  );
}
