type ExportSection = {
  title: string;
  columns: string[];
  rows: Array<Array<string | number>>;
};

type ExportKpi = {
  label: string;
  value: number;
  previousValue?: number;
  change?: number;
  suffix?: string;
};

type ExportPoint = {
  date?: string;
  label: string;
  value: number;
  previous?: number;
};

// Secciones del CSV de un dashboard, armadas con los datos ya cargados.
export const kpiExportSection = (kpis: ExportKpi[]): ExportSection => ({
  title: "Indicadores",
  columns: ["Indicador", "Valor", "Periodo anterior", "Variación %"],
  rows: kpis.map((kpi) => [
    kpi.suffix ? `${kpi.label} (${kpi.suffix.trim()})` : kpi.label,
    kpi.value,
    kpi.previousValue ?? "",
    kpi.change ?? "",
  ]),
});

export const seriesExportSection = (
  title: string,
  valueLabel: string,
  points: ExportPoint[],
): ExportSection => {
  const compared = points.some((point) => point.previous !== undefined);

  return {
    title,
    columns: compared
      ? ["Fecha", valueLabel, "Periodo anterior"]
      : ["Fecha", valueLabel],
    rows: points.map((point) =>
      compared
        ? [point.date ?? point.label, point.value, point.previous ?? 0]
        : [point.date ?? point.label, point.value],
    ),
  };
};

export const breakdownExportSection = (
  title: string,
  nameLabel: string,
  valueLabel: string,
  entries: Array<{ name: string; value: number }>,
): ExportSection => ({
  title,
  columns: [nameLabel, valueLabel],
  rows: entries.map((entry) => [entry.name, entry.value]),
});

export const tableExportSection = (
  title: string,
  columns: Array<{ key: string; label: string }>,
  rows: Array<Record<string, string | number | undefined>>,
): ExportSection => ({
  title,
  columns: columns.map((column) => column.label),
  rows: rows.map((row) => columns.map((column) => row[column.key] ?? "")),
});
