"use client";

import { useId } from "react";
import clsx from "clsx";
import { useReducedMotion } from "framer-motion";
import {
  Area,
  ComposedChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  Pie,
  PieChart,
  PolarAngleAxis,
  RadialBar,
  RadialBarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { adminCardClass } from "@/components/admin/ui/admin-styles";

type Point = {
  date?: string;
  label: string;
  value: number;
  previous?: number;
  [key: string]: string | number | undefined;
};
type Breakdown = { name: string; value: number; color?: string };

const SERIES = [1, 2, 3, 4, 5, 6, 7, 8].map(
  (slot) => `var(--admin-series-${slot})`,
);
const PREVIOUS_COLOR = "var(--admin-series-previous)";
const axisColor = "var(--admin-chart-axis)";
const gridColor = "var(--admin-chart-grid)";
const axisTick = { fontSize: 11, fill: axisColor };

// Entrada de las gráficas: las marcas se dibujan después de que aparece la
// tarjeta. Con "reducir movimiento" no se anima nada.
const entryAnimation = (reducedMotion: boolean | null, begin = 150) => ({
  isAnimationActive: !reducedMotion,
  animationBegin: begin,
  animationDuration: 900,
  animationEasing: "ease-out" as const,
});

const numberFormat = new Intl.NumberFormat("es-CO", {
  maximumFractionDigits: 1,
});

const formatHoursEquivalent = (minutes: number) =>
  `${(minutes / 60).toLocaleString("es-CO", { maximumFractionDigits: 2 })} h`;

const tooltipBoxClass =
  "rounded-xl bg-[var(--admin-chart-tooltip-bg)] px-3 py-2 text-xs text-[var(--admin-chart-tooltip-text)] shadow-six-pop";

const Swatch = ({ color, dashed }: { color: string; dashed?: boolean }) => (
  <span
    aria-hidden="true"
    className="inline-block h-0.5 w-4 shrink-0 rounded-full"
    style={
      dashed
        ? {
            backgroundImage: `repeating-linear-gradient(90deg, ${color} 0 4px, transparent 4px 7px)`,
          }
        : { backgroundColor: color }
    }
  />
);

const Dot = ({ color }: { color: string }) => (
  <span
    aria-hidden="true"
    className="inline-block h-2.5 w-2.5 shrink-0 rounded-[3px]"
    style={{ backgroundColor: color }}
  />
);

export const DashboardChartCard = ({
  title,
  subtitle,
  children,
  className = "",
  chartClassName = "h-56",
  order = 0,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  className?: string;
  chartClassName?: string;
  // Posición en la rejilla: escalona la animación de entrada.
  order?: number;
}) => (
  <section
    style={{ animationDelay: `${order * 60}ms` }}
    className={clsx(
      adminCardClass,
      "flex h-full min-w-0 flex-col p-4 motion-safe:animate-six-up",
      className,
    )}
  >
    <div className="mb-3 min-w-0">
      <h2 className="truncate text-sm font-bold tracking-tight text-six-ink">
        {title}
      </h2>
      {subtitle && (
        <p className="mt-0.5 truncate text-xs text-six-mut" title={subtitle}>
          {subtitle}
        </p>
      )}
    </div>
    <div
      role="img"
      aria-label={`${title}${subtitle ? `: ${subtitle}` : ""}`}
      className={clsx(chartClassName, "mt-auto min-w-0")}
    >
      {children}
    </div>
  </section>
);

const EmptyChart = () => (
  <div className="flex h-full min-h-24 items-center justify-center rounded-xl bg-six-ink/5 px-3 text-center text-xs text-six-mut dark:bg-white/5">
    Sin datos para este periodo
  </div>
);

const TimeTooltip = ({
  active,
  payload,
  label,
  name,
  color,
  secondaryKey,
  secondaryName,
  showHoursEquivalent,
  hasPrevious,
  weekly,
}: {
  active?: boolean;
  payload?: Array<{ payload?: Point }>;
  label?: string;
  name: string;
  color: string;
  secondaryKey?: string;
  secondaryName?: string;
  showHoursEquivalent?: boolean;
  hasPrevious: boolean;
  weekly: boolean;
}) => {
  const point = payload?.[0]?.payload;
  if (!active || !point) return null;

  return (
    <div className={tooltipBoxClass}>
      <p className="mb-1.5 font-semibold text-[var(--admin-chart-tooltip-label)]">
        {weekly ? `Semana del ${label}` : label}
      </p>
      <p className="flex items-center gap-2">
        <Swatch color={color} />
        <span>{name}</span>
        <span className="ml-auto pl-3 font-bold tabular-nums">
          {numberFormat.format(point.value)}
        </span>
      </p>
      {hasPrevious && (
        <p className="mt-1 flex items-center gap-2">
          <Swatch color={PREVIOUS_COLOR} dashed />
          <span>Periodo anterior</span>
          <span className="ml-auto pl-3 font-bold tabular-nums">
            {numberFormat.format(point.previous ?? 0)}
          </span>
        </p>
      )}
      {showHoursEquivalent && (
        <p className="mt-1">Equivale a {formatHoursEquivalent(point.value)}</p>
      )}
      {secondaryKey && secondaryName && (
        <p className="mt-1">
          {secondaryName}:{" "}
          <span className="font-bold tabular-nums">
            {numberFormat.format(Number(point[secondaryKey] ?? 0))}
          </span>
        </p>
      )}
    </div>
  );
};

const WEEKLY_THRESHOLD = 45;

// Con más de 45 días la serie diaria es ruido: se agrupa por semanas. Los
// conteos se suman; los promedios se promedian sobre los días con datos.
const bucketWeekly = (
  data: Point[],
  mode: "sum" | "average",
  secondaryKey?: string,
): Point[] => {
  const combine = (values: number[], how: "sum" | "average") => {
    const total = values.reduce((sum, value) => sum + value, 0);
    if (how === "sum") return total;
    const withData = values.filter((value) => value > 0).length;
    return withData ? Math.round((total / withData) * 10) / 10 : 0;
  };
  const hasPrevious = data.some((point) => point.previous !== undefined);
  const weeks: Point[] = [];

  for (let index = 0; index < data.length; index += 7) {
    const days = data.slice(index, index + 7);
    const week: Point = {
      date: days[0].date,
      label: days[0].label,
      value: combine(
        days.map((day) => day.value),
        mode,
      ),
    };
    if (hasPrevious) {
      week.previous = combine(
        days.map((day) => day.previous ?? 0),
        mode,
      );
    }
    if (secondaryKey) {
      week[secondaryKey] = combine(
        days.map((day) => Number(day[secondaryKey] ?? 0)),
        "sum",
      );
    }
    weeks.push(week);
  }

  return weeks;
};

// Serie en el tiempo. Si los puntos traen `previous`, dibuja el periodo
// anterior como línea punteada sobre el mismo eje.
export const DashboardLineChart = ({
  data: dailyData,
  bucket = "sum",
  series = 1,
  name = "Valor",
  secondaryKey,
  secondaryName,
  allowDecimals = false,
  showHoursEquivalent = false,
  singleValue = false,
  showDots,
  xAxisTicks,
}: {
  data: Point[];
  // Cómo se combinan los días al agrupar por semana; "none" para series que no son fechas.
  bucket?: "sum" | "average" | "none";
  series?: number;
  name?: string;
  secondaryKey?: string;
  secondaryName?: string;
  allowDecimals?: boolean;
  showHoursEquivalent?: boolean;
  singleValue?: boolean;
  showDots?: boolean;
  xAxisTicks?: Array<string | number>;
}) => {
  const reducedMotion = useReducedMotion();
  const gradientId = `dashboard-line-${useId().replace(/:/g, "")}`;
  const color = SERIES[(series - 1) % SERIES.length];
  if (dailyData.length === 0) return <EmptyChart />;

  const weekly =
    bucket !== "none" && !singleValue && dailyData.length > WEEKLY_THRESHOLD;
  const data = weekly
    ? bucketWeekly(dailyData, bucket, secondaryKey)
    : dailyData;
  const hasPrevious = data.some((point) => point.previous !== undefined);
  const dots = showDots ?? data.length <= 14;
  const tooltip = (
    <Tooltip
      cursor={{ stroke: axisColor, strokeWidth: 1 }}
      content={
        <TimeTooltip
          name={name}
          color={color}
          secondaryKey={secondaryKey}
          secondaryName={secondaryName}
          showHoursEquivalent={showHoursEquivalent}
          hasPrevious={hasPrevious}
          weekly={weekly}
        />
      }
    />
  );
  const xAxis = (
    <XAxis
      dataKey="label"
      tick={axisTick}
      tickLine={false}
      axisLine={false}
      tickMargin={8}
      minTickGap={28}
      ticks={xAxisTicks?.map(String)}
      interval={xAxisTicks ? 0 : "preserveStartEnd"}
    />
  );
  const yAxis = (
    <YAxis
      tick={axisTick}
      tickLine={false}
      axisLine={false}
      width={36}
      allowDecimals={allowDecimals}
    />
  );

  if (singleValue) {
    return (
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid stroke={gridColor} vertical={false} />
          {xAxis}
          {yAxis}
          {tooltip}
          <Bar
            dataKey="value"
            name={name}
            fill={color}
            radius={[4, 4, 0, 0]}
            maxBarSize={44}
            {...entryAnimation(reducedMotion)}
          />
        </BarChart>
      </ResponsiveContainer>
    );
  }

  return (
    <div className="flex h-full flex-col">
      {(hasPrevious || weekly) && (
        <div className="mb-2 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-six-mut">
          {hasPrevious && (
            <>
              <span className="inline-flex items-center gap-2">
                <Swatch color={color} />
                {name}
              </span>
              <span className="inline-flex items-center gap-2">
                <Swatch color={PREVIOUS_COLOR} dashed />
                Periodo anterior
              </span>
            </>
          )}
          {weekly && <span className="ml-auto">Por semana</span>}
        </div>
      )}
      <div className="min-h-0 flex-1">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart
            data={data}
            margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
          >
            <defs>
              <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={color} stopOpacity={0.18} />
                <stop offset="100%" stopColor={color} stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid stroke={gridColor} vertical={false} />
            {xAxis}
            {yAxis}
            {tooltip}
            {hasPrevious && (
              <Line
                type="monotone"
                dataKey="previous"
                stroke={PREVIOUS_COLOR}
                strokeWidth={1.5}
                strokeDasharray="4 4"
                dot={false}
                activeDot={false}
                {...entryAnimation(reducedMotion)}
              />
            )}
            <Area
              type="monotone"
              dataKey="value"
              name={name}
              stroke={color}
              strokeWidth={2}
              fill={`url(#${gradientId})`}
              dot={dots ? { r: 3, fill: color, strokeWidth: 0 } : false}
              activeDot={{
                r: 5,
                fill: color,
                stroke: "rgb(var(--six-surface))",
                strokeWidth: 2,
              }}
              {...entryAnimation(reducedMotion)}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

const BreakdownTooltip = ({
  active,
  payload,
  name,
  showHoursEquivalent,
}: {
  active?: boolean;
  payload?: Array<{ payload?: Breakdown & { fill?: string } }>;
  name: string;
  showHoursEquivalent?: boolean;
}) => {
  const entry = payload?.[0]?.payload;
  if (!active || !entry) return null;

  return (
    <div className={tooltipBoxClass}>
      <p className="mb-1 font-semibold text-[var(--admin-chart-tooltip-label)]">
        {entry.name}
      </p>
      <p>
        {name}:{" "}
        <span className="font-bold tabular-nums">
          {numberFormat.format(entry.value)}
        </span>
        {showHoursEquivalent && ` min (${formatHoursEquivalent(entry.value)})`}
      </p>
    </div>
  );
};

// Barras por categoría. Un solo color para magnitudes; `semanticColors` usa el
// color de cada entrada cuando representa un estado (finalizado, cancelado…).
export const DashboardBarChart = ({
  data,
  series = 1,
  name = "Valor",
  layout = "columns",
  semanticColors = false,
  showHoursEquivalent = false,
}: {
  data: Breakdown[];
  series?: number;
  name?: string;
  layout?: "columns" | "rows";
  semanticColors?: boolean;
  showHoursEquivalent?: boolean;
}) => {
  const reducedMotion = useReducedMotion();
  if (data.length === 0) return <EmptyChart />;

  const color = SERIES[(series - 1) % SERIES.length];
  const rows = layout === "rows";
  const cells = data.map((entry) => (
    <Cell
      key={entry.name}
      fill={semanticColors ? (entry.color ?? color) : color}
    />
  ));
  const tooltip = (
    <Tooltip
      cursor={{ fill: "var(--admin-chart-cursor)" }}
      content={
        <BreakdownTooltip
          name={name}
          showHoursEquivalent={showHoursEquivalent}
        />
      }
    />
  );

  if (rows) {
    // Lista de barras en HTML: cada fila lleva su nombre y su valor, y se
    // adapta a tarjetas estrechas. El tooltip aparece al pasar el cursor o al
    // enfocar la fila con el teclado.
    const max = Math.max(...data.map((entry) => entry.value), 0);

    return (
      <ul className="flex h-full flex-col justify-center gap-2.5">
        {data.map((entry, index) => (
          <li
            key={entry.name}
            tabIndex={0}
            className="group relative min-w-0 rounded-md outline-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-six-vio/50"
          >
            <div
              role="tooltip"
              className={clsx(
                tooltipBoxClass,
                "pointer-events-none absolute bottom-full left-0 z-20 mb-1 hidden whitespace-nowrap group-hover:block group-focus-visible:block",
              )}
            >
              <p className="mb-1 font-semibold text-[var(--admin-chart-tooltip-label)]">
                {entry.name}
              </p>
              <p>
                {name}:{" "}
                <span className="font-bold tabular-nums">
                  {numberFormat.format(entry.value)}
                </span>
                {showHoursEquivalent &&
                  ` min (${formatHoursEquivalent(entry.value)})`}
              </p>
            </div>
            <div className="flex items-baseline justify-between gap-3 text-[13px] leading-tight">
              <span className="min-w-0 truncate text-six-mut">
                {entry.name}
              </span>
              <span className="font-semibold text-six-ink tabular-nums">
                {numberFormat.format(entry.value)}
              </span>
            </div>
            <div className="mt-1 h-2 overflow-hidden rounded-full bg-six-ink/5 dark:bg-white/5">
              <div
                className="h-full origin-left rounded-full motion-safe:animate-admin-grow"
                style={{
                  animationDelay: `${150 + index * 60}ms`,
                  width: max > 0 ? `${(entry.value / max) * 100}%` : 0,
                  backgroundColor: semanticColors
                    ? (entry.color ?? color)
                    : color,
                }}
              />
            </div>
          </li>
        ))}
      </ul>
    );
  }

  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
        <CartesianGrid stroke={gridColor} vertical={false} />
        <XAxis
          dataKey="name"
          tick={axisTick}
          tickLine={false}
          axisLine={false}
          tickMargin={8}
          interval={0}
        />
        <YAxis
          tick={axisTick}
          tickLine={false}
          axisLine={false}
          width={36}
          allowDecimals={false}
        />
        {tooltip}
        <Bar
          dataKey="value"
          name={name}
          radius={[4, 4, 0, 0]}
          maxBarSize={44}
          {...entryAnimation(reducedMotion)}
        >
          {cells}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
};

// Reparto de un total. La leyenda lleva nombre, valor y porcentaje para que la
// lectura no dependa solo del color.
export const DashboardDonutChart = ({
  data,
  totalLabel = "Total",
  semanticColors = false,
  compact = false,
}: {
  data: Breakdown[];
  totalLabel?: string;
  semanticColors?: boolean;
  // Dona con la leyenda al lado, para tarjetas bajas.
  compact?: boolean;
}) => {
  const reducedMotion = useReducedMotion();
  const total = data.reduce((sum, entry) => sum + entry.value, 0);
  if (data.length === 0 || total === 0) return <EmptyChart />;

  const colorOf = (entry: Breakdown, index: number) =>
    semanticColors
      ? (entry.color ?? SERIES[index % SERIES.length])
      : SERIES[index % SERIES.length];

  return (
    <div
      className={clsx(
        "flex h-full items-center justify-center",
        compact ? "gap-4" : "flex-col gap-5",
      )}
    >
      <div
        className={clsx(
          "relative shrink-0",
          compact ? "h-36 w-36 sm:h-40 sm:w-40" : "h-40 w-40",
        )}
      >
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              dataKey="value"
              nameKey="name"
              innerRadius="64%"
              outerRadius="92%"
              paddingAngle={2}
              stroke="rgb(var(--six-surface))"
              strokeWidth={2}
              {...entryAnimation(reducedMotion)}
            >
              {data.map((entry, index) => (
                <Cell key={entry.name} fill={colorOf(entry, index)} />
              ))}
            </Pie>
            <Tooltip
              wrapperStyle={{ zIndex: 20 }}
              content={<BreakdownTooltip name="Cantidad" />}
            />
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span
            className={clsx(
              "font-bold tracking-tight text-six-ink tabular-nums",
              "text-2xl",
            )}
          >
            {numberFormat.format(total)}
          </span>
          <span className={"text-xs text-six-mut"}>{totalLabel}</span>
        </div>
      </div>
      <ul
        className={clsx(
          "min-w-0",
          compact
            ? "flex-1 space-y-1.5 text-[13px]"
            : "w-full space-y-2 text-sm",
        )}
      >
        {data.map((entry, index) => (
          <li
            key={entry.name}
            title={`${entry.name}: ${numberFormat.format((entry.value / total) * 100)}%`}
            className="flex min-w-0 items-center gap-1.5"
          >
            <Dot color={colorOf(entry, index)} />
            <span className="min-w-0 flex-1 truncate text-six-mut">
              {entry.name}
            </span>
            <span className="font-semibold text-six-ink tabular-nums">
              {numberFormat.format(entry.value)}
            </span>
            {!compact && (
              <span className="w-11 text-right text-[11px] text-six-mut tabular-nums">
                {numberFormat.format((entry.value / total) * 100)}%
              </span>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
};

// Barra única repartida en partes, con cada parte rotulada debajo.
export const DashboardSplitBar = ({
  segments,
}: {
  segments: Array<{ name: string; value: number; series: number }>;
}) => {
  const total = segments.reduce((sum, segment) => sum + segment.value, 0);

  return (
    <div>
      <div
        className="flex h-3 gap-0.5 overflow-hidden rounded-full bg-six-ink/5 dark:bg-white/5"
        aria-hidden="true"
      >
        {total > 0 &&
          segments
            .filter((segment) => segment.value > 0)
            .map((segment) => (
              <span
                key={segment.name}
                className="h-full origin-left first:rounded-l-full last:rounded-r-full motion-safe:animate-admin-grow"
                style={{
                  width: `${(segment.value / total) * 100}%`,
                  backgroundColor: SERIES[(segment.series - 1) % SERIES.length],
                }}
              />
            ))}
      </div>
      <ul className="mt-3 flex flex-wrap gap-x-6 gap-y-2 text-sm">
        {segments.map((segment) => (
          <li key={segment.name} className="flex items-center gap-2">
            <Dot color={SERIES[(segment.series - 1) % SERIES.length]} />
            <span className="text-six-mut">{segment.name}</span>
            <span className="font-semibold text-six-ink tabular-nums">
              {numberFormat.format(segment.value)}
            </span>
            {total > 0 && (
              <span className="text-xs text-six-mut tabular-nums">
                {numberFormat.format((segment.value / total) * 100)}%
              </span>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
};

const RateTooltip = ({
  active,
  payload,
}: {
  active?: boolean;
  payload?: Array<{
    payload?: { name: string; value: number; detail?: string };
  }>;
}) => {
  const entry = payload?.[0]?.payload;
  if (!active || !entry) return null;

  return (
    <div className={clsx(tooltipBoxClass, "max-w-[15rem]")}>
      <p className="mb-1 font-semibold text-[var(--admin-chart-tooltip-label)]">
        {entry.name}:{" "}
        <span className="tabular-nums">
          {numberFormat.format(entry.value)}%
        </span>
      </p>
      {entry.detail && <p>{entry.detail}</p>}
    </div>
  );
};

// Tasas (0-100 %) como anillos concéntricos: cada anillo es una tasa distinta
// sobre la misma escala, con su valor rotulado en la leyenda.
export const DashboardRadialChart = ({
  data,
}: {
  data: Array<{ name: string; value: number; detail?: string }>;
}) => {
  const reducedMotion = useReducedMotion();
  if (data.length === 0) return <EmptyChart />;

  const rings = data.map((entry, index) => ({
    ...entry,
    fill: SERIES[index % SERIES.length],
  }));

  return (
    <div className="flex h-full items-center justify-center gap-4">
      <div className="h-36 w-36 shrink-0 sm:h-40 sm:w-40">
        <ResponsiveContainer width="100%" height="100%">
          <RadialBarChart
            data={rings}
            innerRadius="38%"
            outerRadius="100%"
            startAngle={90}
            endAngle={-270}
            barCategoryGap={2}
          >
            <PolarAngleAxis type="number" domain={[0, 100]} tick={false} />
            <Tooltip
              cursor={false}
              wrapperStyle={{ zIndex: 20 }}
              content={<RateTooltip />}
            />
            <RadialBar
              dataKey="value"
              cornerRadius={8}
              background={{ fill: "var(--admin-chart-grid)" }}
              {...entryAnimation(reducedMotion)}
            />
          </RadialBarChart>
        </ResponsiveContainer>
      </div>
      <ul className="min-w-0 flex-1 space-y-1.5 text-[13px]">
        {rings.map((ring) => (
          <li
            key={ring.name}
            title={ring.detail}
            className="flex min-w-0 items-center gap-1.5"
          >
            <Dot color={ring.fill} />
            <span className="min-w-0 flex-1 truncate text-six-mut">
              {ring.name}
            </span>
            <span className="font-semibold text-six-ink tabular-nums">
              {numberFormat.format(ring.value)}%
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
};
