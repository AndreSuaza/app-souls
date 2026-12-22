import { DEFAULT_DASHBOARD_DAYS, type AdminDashboardFilters } from "@/schemas";

export type DashboardPeriod = {
  from: Date;
  to: Date;
  previousFrom: Date;
  previousTo: Date;
  days: number;
  fromKey: string;
  toKey: string;
};

export type DashboardChartType = "line" | "bar" | "area" | "donut";

export const dashboardChartComposition: Record<string, readonly DashboardChartType[]> = {
  general: ["line", "bar", "area", "donut"],
  tournaments: ["line", "donut", "bar", "line"],
  users: ["line", "donut", "bar", "bar"],
  simulator: ["line", "area", "bar", "bar"],
  pv: ["line", "bar", "bar", "bar"],
};

export const isDashboardChartCompositionValid = (dashboard: string) => {
  const types = dashboardChartComposition[dashboard] ?? [];
  return types.every((type, index) => types.indexOf(type) === index || types.filter((item) => item === type).length <= 2);
};

const startOfDay = (date: Date) => {
  const value = new Date(date);
  value.setHours(0, 0, 0, 0);
  return value;
};

const endOfDay = (date: Date) => {
  const value = new Date(date);
  value.setHours(23, 59, 59, 999);
  return value;
};

const toDateKey = (date: Date) => date.toISOString().slice(0, 10);

export const resolveDashboardPeriod = (
  filters: AdminDashboardFilters = {},
  now = new Date(),
): DashboardPeriod => {
  const fallbackDays = ["7", "30", "90"].includes(filters.preset ?? "")
    ? Number(filters.preset)
    : DEFAULT_DASHBOARD_DAYS;
  const to = filters.to ? endOfDay(new Date(`${filters.to}T00:00:00`)) : endOfDay(now);
  const from = filters.from
    ? startOfDay(new Date(`${filters.from}T00:00:00`))
    : startOfDay(new Date(to.getTime() - (fallbackDays - 1) * 86_400_000));
  const days = Math.max(1, Math.ceil((to.getTime() - from.getTime()) / 86_400_000));
  const previousTo = new Date(from.getTime() - 1);
  const previousFrom = new Date(previousTo.getTime() - days * 86_400_000 + 1);

  return {
    from,
    to,
    previousFrom,
    previousTo,
    days,
    fromKey: toDateKey(from),
    toKey: toDateKey(to),
  };
};

export const buildDateSeries = (
  period: DashboardPeriod,
  values: Map<string, number>,
) => {
  const result: Array<{ date: string; label: string; value: number }> = [];
  const cursor = new Date(period.from);

  while (cursor <= period.to) {
    const date = toDateKey(cursor);
    result.push({
      date,
      label: new Intl.DateTimeFormat("es-CO", { day: "2-digit", month: "short" }).format(cursor),
      value: values.get(date) ?? 0,
    });
    cursor.setDate(cursor.getDate() + 1);
  }

  return result;
};

export const buildSparseDateSeries = (values: Map<string, number>) =>
  [...values.entries()]
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([date, value]) => ({
      date,
      label: new Intl.DateTimeFormat("es-CO", {
        day: "2-digit",
        month: "short",
      }).format(new Date(`${date}T00:00:00.000Z`)),
      value,
    }));

export const addToDateMap = (map: Map<string, number>, date: Date, amount = 1) => {
  const key = toDateKey(date);
  map.set(key, (map.get(key) ?? 0) + amount);
};

export type DashboardAverageValue = { total: number; count: number };

export const addToAverageDateMap = (
  map: Map<string, DashboardAverageValue>,
  date: Date,
  value: number,
) => {
  if (!Number.isFinite(date.getTime()) || !Number.isFinite(value) || value < 0) {
    return;
  }

  const key = toDateKey(date);
  const current = map.get(key) ?? { total: 0, count: 0 };
  map.set(key, {
    total: current.total + value,
    count: current.count + 1,
  });
};

const averageValue = ({ total, count }: DashboardAverageValue) =>
  count > 0 ? Math.round((total / count) * 10) / 10 : 0;

export const buildAverageDateSeries = (
  period: DashboardPeriod,
  values: Map<string, DashboardAverageValue>,
) =>
  buildDateSeries(
    period,
    new Map(
      [...values.entries()].map(([date, value]) => [date, averageValue(value)]),
    ),
  );

export const buildSparseAverageDateSeries = (
  values: Map<string, DashboardAverageValue>,
) =>
  [...values.entries()]
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([date, value]) => ({
      date,
      label: new Intl.DateTimeFormat("es-CO", {
        day: "2-digit",
        month: "short",
      }).format(new Date(`${date}T00:00:00.000Z`)),
      value: averageValue(value),
    }));

export const buildTopPlayersAverageSeries = (values: number[]) => {
  const sortedValues = values
    .filter((value) => Number.isFinite(value))
    .slice()
    .sort((left, right) => right - left);

  if (sortedValues.length === 0) return [];

  const series = [{ label: "0", value: 0, players: 0 }];
  let total = 0;

  sortedValues.forEach((value, index) => {
    const players = index + 1;
    total += value;
    series.push({
      label: String(players),
      value: Math.round((total / players) * 10) / 10,
      players,
    });
  });

  return series;
};

export const buildNiceIntegerTicks = (maxValue: number, targetTickCount = 7) => {
  if (!Number.isFinite(maxValue) || maxValue <= 0) return [0];

  const roughStep = maxValue / Math.max(1, targetTickCount);
  const magnitude = 10 ** Math.floor(Math.log10(roughStep));
  const normalizedStep = roughStep / magnitude;
  const factor = normalizedStep <= 1
    ? 1
    : normalizedStep <= 2
      ? 2
      : normalizedStep <= 2.5
        ? 2.5
        : normalizedStep <= 5
          ? 5
          : 10;
  const step = factor * magnitude;
  const tickMax = Math.ceil(maxValue / step) * step;
  const tickCount = Math.floor(tickMax / step);

  return Array.from({ length: tickCount + 1 }, (_, index) =>
    Math.round(index * step * 100) / 100,
  );
};

export const percentageChange = (current: number, previous: number) => {
  if (previous === 0) return current === 0 ? 0 : 100;
  return Math.round(((current - previous) / previous) * 1000) / 10;
};

export const serializeDate = (date: Date | null | undefined) =>
  date ? date.toISOString() : null;

// Serie del periodo con el valor del mismo día relativo del periodo anterior,
// para dibujar ambas curvas sobre el mismo eje.
export const buildComparedDateSeries = (
  period: DashboardPeriod,
  values: Map<string, number>,
  previousValues: Map<string, number>,
) => {
  const previousCursor = new Date(period.previousFrom);

  return buildDateSeries(period, values).map((point) => {
    const previous = previousValues.get(toDateKey(previousCursor)) ?? 0;
    previousCursor.setDate(previousCursor.getDate() + 1);
    return { ...point, previous };
  });
};

export const sumValues = (values: Iterable<number>) => {
  let total = 0;
  for (const value of values) total += value;
  return total;
};

export const percentageOf = (part: number, total: number) =>
  total === 0 ? 0 : Math.round((part / total) * 1000) / 10;

// Divide a quienes estuvieron activos en dos periodos consecutivos.
export const splitRetention = (
  currentIds: Iterable<string>,
  previousIds: Iterable<string>,
) => {
  const current = new Set(currentIds);
  const previous = new Set(previousIds);
  let returning = 0;
  current.forEach((id) => {
    if (previous.has(id)) returning += 1;
  });

  return {
    returning,
    fresh: current.size - returning,
    lost: previous.size - returning,
    previousTotal: previous.size,
    currentTotal: current.size,
    retentionRate: percentageOf(returning, previous.size),
  };
};
