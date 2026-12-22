"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import clsx from "clsx";
import type { IconType } from "react-icons";
import {
  IoArrowDown,
  IoArrowUp,
  IoCloseOutline,
  IoGameControllerOutline,
  IoPeopleOutline,
  IoPersonAddOutline,
  IoPulseOutline,
  IoRefreshOutline,
  IoRemove,
  IoRibbonOutline,
  IoStatsChartOutline,
  IoTimeOutline,
  IoTrophyOutline,
  IoVolumeMuteOutline,
} from "react-icons/io5";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import type { DashboardKpi } from "@/actions/admin/dashboard-analytics.action";
import {
  adminCardClass,
  adminFieldClass,
  adminGhostButtonClass,
} from "@/components/admin/ui/admin-styles";
import { useUIStore } from "@/store/ui/ui.store";
import {
  AdminDashboardExport,
  type DashboardExportSection,
} from "./AdminDashboardExport";

type DashboardKind = "general" | "tournaments" | "users" | "simulator" | "pv";

type DashboardTournamentOption = {
  id: string;
  title: string;
  date: string;
  status: string;
};

type SelectDefinition = {
  key: string;
  label: string;
  allLabel: string;
  options: Array<{ value: string; label: string }>;
};

const PRESETS = [
  { value: "7", label: "7 días" },
  { value: "30", label: "30 días" },
  { value: "90", label: "90 días" },
] as const;

const DIMENSION_KEYS = [
  "storeId",
  "tournamentId",
  "format",
  "status",
  "role",
  "userStatus",
  "mode",
  "matchMode",
  "simulatorStatus",
];

const useDashboardNavigation = () => {
  const [isPending, startTransition] = useTransition();
  const showLoading = useUIStore((state) => state.showLoading);
  const hideLoading = useUIStore((state) => state.hideLoading);
  const wasPending = useRef(false);

  useEffect(() => {
    if (isPending) {
      wasPending.current = true;
      showLoading("Cargando datos del dashboard...");
      return;
    }

    if (wasPending.current) {
      wasPending.current = false;
      hideLoading();
    }
  }, [hideLoading, isPending, showLoading]);

  return (action: () => void) => {
    startTransition(action);
  };
};

const tournamentStatusLabels: Record<string, string> = {
  pending: "Pendiente",
  in_progress: "En curso",
  finished: "Finalizado",
  cancelled: "Cancelado",
};

const formatTournamentOptionDate = (value: string) =>
  new Intl.DateTimeFormat("es-CO", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "America/Bogota",
  }).format(new Date(value));

const TournamentFilter = ({
  tournaments,
  onSelect,
}: {
  tournaments: DashboardTournamentOption[];
  onSelect: (id: string) => void;
}) => {
  const searchParams = useSearchParams();
  const selectedId = searchParams.get("tournamentId") ?? "";
  const selectedTournament = tournaments.find(({ id }) => id === selectedId);
  const [query, setQuery] = useState(selectedTournament?.title ?? "");
  const [debouncedQuery, setDebouncedQuery] = useState(query);
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    setQuery(selectedTournament?.title ?? "");
  }, [selectedTournament?.title]);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedQuery(query), 300);
    return () => window.clearTimeout(timer);
  }, [query]);

  const filteredTournaments = useMemo(() => {
    const normalizedQuery = debouncedQuery.trim().toLocaleLowerCase("es");
    if (!normalizedQuery || debouncedQuery === selectedTournament?.title) {
      return tournaments.slice(0, 50);
    }
    return tournaments
      .filter((tournament) =>
        tournament.title.toLocaleLowerCase("es").includes(normalizedQuery),
      )
      .slice(0, 50);
  }, [debouncedQuery, selectedTournament?.title, tournaments]);

  const choose = (id: string, title: string) => {
    setQuery(title);
    setIsOpen(false);
    onSelect(id);
  };

  return (
    <div className="relative w-full min-w-0 sm:w-auto sm:min-w-[9rem] sm:max-w-[13rem] sm:flex-1">
      <input
        aria-label="Torneo"
        value={query}
        onChange={(event) => {
          setQuery(event.target.value);
          setIsOpen(true);
          if (!event.target.value && selectedId) onSelect("");
        }}
        onFocus={() => setIsOpen(true)}
        onBlur={() => window.setTimeout(() => setIsOpen(false), 150)}
        placeholder="Buscar torneo"
        autoComplete="off"
        role="combobox"
        aria-expanded={isOpen}
        aria-controls="admin-tournament-options"
        className={clsx(adminFieldClass, selectedTournament && "pr-9")}
      />
      {selectedTournament && (
        <button
          type="button"
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => choose("", "")}
          className="absolute bottom-0 right-0 inline-flex h-9 w-9 items-center justify-center text-six-mut hover:text-six-ink"
          aria-label="Mostrar todos los torneos"
        >
          <IoCloseOutline size={18} aria-hidden="true" />
        </button>
      )}
      {isOpen && filteredTournaments.length > 0 && (
        <div
          id="admin-tournament-options"
          role="listbox"
          className="absolute left-0 top-full z-30 mt-2 max-h-72 w-72 max-w-[80vw] overflow-y-auto rounded-xl bg-six-surface p-1.5 shadow-six-pop ring-1 ring-six-ink/10"
        >
          {filteredTournaments.map((tournament) => (
            <button
              key={tournament.id}
              type="button"
              role="option"
              aria-selected={selectedId === tournament.id}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => choose(tournament.id, tournament.title)}
              className="w-full rounded-xl px-3 py-2 text-left hover:bg-six-ink/10"
            >
              <span className="block truncate text-sm font-semibold text-six-ink">
                {tournament.title}
              </span>
              <span className="block text-xs text-six-mut">
                {formatTournamentOptionDate(tournament.date)} ·{" "}
                {tournamentStatusLabels[tournament.status] ?? tournament.status}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

const selectsByKind = (
  kind: DashboardKind,
  stores: Array<{ id: string; name: string }>,
): SelectDefinition[] => {
  const store: SelectDefinition = {
    key: "storeId",
    label: "Tienda",
    allLabel: "Todas las tiendas",
    options: stores.map(({ id, name }) => ({ value: id, label: name })),
  };
  const role: SelectDefinition = {
    key: "role",
    label: "Rol",
    allLabel: "Todos los roles",
    options: [
      { value: "player", label: "Jugadores" },
      { value: "store", label: "Tienda" },
      { value: "news", label: "Noticias" },
      { value: "admin", label: "Admin" },
    ],
  };
  const userStatus: SelectDefinition = {
    key: "userStatus",
    label: "Estado de la cuenta",
    allLabel: "Todos los estados",
    options: [
      { value: "active", label: "Activos" },
      { value: "inactive", label: "Inactivos" },
      { value: "banned", label: "Baneados" },
    ],
  };

  if (kind === "tournaments") {
    return [
      store,
      {
        key: "format",
        label: "Formato",
        allLabel: "Todos los formatos",
        options: [
          { value: "Masters", label: "Masters" },
          { value: "Elimination", label: "Eliminación" },
        ],
      },
      {
        key: "status",
        label: "Estado",
        allLabel: "Todos los estados",
        options: [
          { value: "pending", label: "Pendientes" },
          { value: "in_progress", label: "En curso" },
          { value: "finished", label: "Finalizados" },
          { value: "cancelled", label: "Cancelados" },
        ],
      },
    ];
  }
  if (kind === "users") return [store, role, userStatus];
  if (kind === "pv") return [role, userStatus];
  if (kind === "simulator") {
    return [
      {
        key: "mode",
        label: "Modo",
        allLabel: "Todos los modos",
        options: [
          { value: "manual", label: "Manual" },
          { value: "matchmaking", label: "Matchmaking" },
        ],
      },
      {
        key: "matchMode",
        label: "Modalidad",
        allLabel: "Todas las modalidades",
        options: [
          { value: "bestOf1", label: "Mejor de 1" },
          { value: "bestOf3", label: "Mejor de 3" },
        ],
      },
      {
        key: "simulatorStatus",
        label: "Estado",
        allLabel: "Todos los estados",
        options: [
          { value: "completed", label: "Finalizadas" },
          { value: "active", label: "Activas" },
        ],
      },
    ];
  }
  return [];
};

// Barra de filtros en una sola fila: periodo, dimensiones y acciones.
// Todo el estado vive en la URL, así que un dashboard filtrado se puede compartir.
export const AdminDashboardToolbar = ({
  kind = "general",
  stores = [],
  tournaments = [],
  exportName,
  exportSections = [],
  className,
}: {
  kind?: DashboardKind;
  stores?: Array<{ id: string; name: string }>;
  tournaments?: DashboardTournamentOption[];
  exportName: string;
  exportSections?: DashboardExportSection[];
  className?: string;
}) => {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const navigate = useDashboardNavigation();
  const preset = searchParams.get("preset") ?? "30";
  const tournamentId = searchParams.get("tournamentId") ?? "";
  const [customOpen, setCustomOpen] = useState(preset === "custom");
  const [from, setFrom] = useState(searchParams.get("from") ?? "");
  const [to, setTo] = useState(searchParams.get("to") ?? "");
  const selects = selectsByKind(kind, stores);
  const activeDimensions = DIMENSION_KEYS.filter((key) =>
    searchParams.get(key),
  ).length;

  useEffect(() => {
    setFrom(searchParams.get("from") ?? "");
    setTo(searchParams.get("to") ?? "");
    if (searchParams.get("preset") === "custom") setCustomOpen(true);
  }, [searchParams]);

  const push = (mutate: (params: URLSearchParams) => void) => {
    const params = new URLSearchParams(searchParams.toString());
    mutate(params);
    const query = params.toString();
    navigate(() => router.push(query ? `${pathname}?${query}` : pathname));
  };

  const applyPreset = (value: string) => {
    setCustomOpen(false);
    push((params) => {
      params.set("preset", value);
      params.delete("from");
      params.delete("to");
      params.delete("tournamentId");
    });
  };

  const applyRange = (nextFrom: string, nextTo: string) => {
    setFrom(nextFrom);
    setTo(nextTo);
    if (!nextFrom || !nextTo || nextFrom > nextTo) return;
    push((params) => {
      params.set("preset", "custom");
      params.set("from", nextFrom);
      params.set("to", nextTo);
      params.delete("tournamentId");
    });
  };

  const applyDimension = (key: string, value: string) =>
    push((params) => {
      if (value) params.set(key, value);
      else params.delete(key);
      if (key === "tournamentId" && value) {
        // Un torneo concreto ignora el periodo y los demás filtros.
        ["preset", "from", "to", "storeId", "format", "status"].forEach(
          (name) => params.delete(name),
        );
      } else if (key !== "tournamentId") {
        params.delete("tournamentId");
      }
    });

  const clearDimensions = () =>
    push((params) => DIMENSION_KEYS.forEach((key) => params.delete(key)));

  const segmentClass = (active: boolean) =>
    clsx(
      "inline-flex h-7 flex-1 items-center justify-center whitespace-nowrap rounded-md px-2 text-[13px] font-semibold transition-colors sm:flex-none",
      active ? "bg-six-vio text-white" : "text-six-mut hover:text-six-ink",
    );

  const iconButtonClass = clsx(
    adminGhostButtonClass,
    "border border-slate-300 dark:border-tournament-dark-border",
  );

  return (
    <section
      aria-label="Filtros del dashboard"
      className={clsx(
        adminCardClass,
        "flex flex-wrap items-center gap-2 rounded-xl p-1.5",
        className,
      )}
    >
      <div
        role="group"
        aria-label="Periodo"
        className="flex w-full gap-0.5 rounded-lg bg-six-ink/5 p-1 dark:bg-white/5 sm:w-auto"
      >
        {PRESETS.map((option) => {
          const active =
            !tournamentId && !customOpen && preset === option.value;

          return (
            <button
              key={option.value}
              type="button"
              aria-pressed={active}
              onClick={() => applyPreset(option.value)}
              className={segmentClass(active)}
            >
              {option.label}
            </button>
          );
        })}
        <button
          type="button"
          aria-pressed={customOpen}
          onClick={() => setCustomOpen(true)}
          className={segmentClass(customOpen)}
        >
          Rango
        </button>
      </div>

      {customOpen && (
        <div className="grid w-full grid-cols-2 gap-2 sm:w-auto">
          <input
            type="date"
            aria-label="Desde"
            value={from}
            max={to || undefined}
            onChange={(event) => applyRange(event.target.value, to)}
            className={adminFieldClass}
          />
          <input
            type="date"
            aria-label="Hasta"
            value={to}
            min={from || undefined}
            onChange={(event) => applyRange(from, event.target.value)}
            className={adminFieldClass}
          />
        </div>
      )}

      {selects.map((definition) => (
        <select
          key={definition.key}
          aria-label={definition.label}
          value={searchParams.get(definition.key) ?? ""}
          onChange={(event) =>
            applyDimension(definition.key, event.target.value)
          }
          className={clsx(
            adminFieldClass,
            "min-w-0 flex-1 basis-[46%] sm:w-auto sm:max-w-[9.5rem] sm:flex-none sm:basis-auto",
            searchParams.get(definition.key) &&
              "border-six-vio text-six-vio dark:border-six-vio dark:text-purple-200",
          )}
        >
          <option value="">{definition.allLabel}</option>
          {definition.options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      ))}
      {kind === "tournaments" && (
        <TournamentFilter
          tournaments={tournaments}
          onSelect={(id) => applyDimension("tournamentId", id)}
        />
      )}

      <div className="ml-auto flex shrink-0 items-center gap-2">
        {activeDimensions > 0 && (
          <button
            type="button"
            onClick={clearDimensions}
            title="Limpiar filtros"
            className={adminGhostButtonClass}
          >
            <IoCloseOutline size={16} aria-hidden="true" />
            Limpiar ({activeDimensions})
          </button>
        )}
        <button
          type="button"
          onClick={() => navigate(() => router.refresh())}
          title="Actualizar datos"
          aria-label="Actualizar datos"
          className={clsx(iconButtonClass, "w-9 px-0")}
        >
          <IoRefreshOutline size={16} aria-hidden="true" />
        </button>
        <AdminDashboardExport fileName={exportName} sections={exportSections} />
      </div>
    </section>
  );
};

// Rango activo y contra qué periodo se compara.
export const AdminDashboardPeriod = ({
  period,
}: {
  period: { label: string; previousLabel: string };
}) => (
  <p className="text-xs text-six-mut">
    <span className="font-semibold text-six-ink">{period.label}</span>
    {" vs. "}
    {period.previousLabel}
  </p>
);

export const AdminDashboardLink = ({
  href,
  children,
}: {
  href: string;
  children: React.ReactNode;
}) => (
  <Link
    href={href}
    className="inline-flex min-h-11 items-center rounded-xl px-3 text-sm font-semibold text-six-vio hover:bg-six-vio/10 dark:text-purple-300"
  >
    {children} →
  </Link>
);

export const AdminDashboardHeader = ({
  title,
  description,
  period,
  children,
}: {
  title: string;
  description: string;
  period?: { label: string; previousLabel: string };
  children?: React.ReactNode;
}) => (
  <header className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
    <div className="min-w-0">
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <h1 className="text-xl font-bold tracking-tight text-six-ink sm:text-2xl">
          {title}
        </h1>
        {period && <AdminDashboardPeriod period={period} />}
      </div>
      <p className="mt-1 max-w-2xl text-sm text-six-mut">{description}</p>
    </div>
    {children && <div className="shrink-0 sm:-mr-3">{children}</div>}
  </header>
);

export const AdminDashboardSectionTitle = ({
  title,
  description,
}: {
  title: string;
  description?: string;
}) => (
  <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
    <h2 className="text-base font-bold tracking-tight text-six-ink">{title}</h2>
    {description && <p className="text-xs text-six-mut">{description}</p>}
  </div>
);

const numberFormat = new Intl.NumberFormat("es-CO", {
  maximumFractionDigits: 1,
});

// El icono se deduce del nombre del indicador: los del simulador llegan ya
// armados desde el servidor de juego y no traen icono.
const KPI_ICONS: Array<[RegExp, IconType]> = [
  [/silenci/i, IoVolumeMuteOutline],
  [/duraci|minuto/i, IoTimeOutline],
  [/partida/i, IoGameControllerOutline],
  [/torneo/i, IoTrophyOutline],
  [/nuevo|registr/i, IoPersonAddOutline],
  [/pv|punto|saldo|ajuste|pase/i, IoRibbonOutline],
  [/usuario|jugador|inscrip/i, IoPeopleOutline],
  [/finaliz|porcentaje|retenci|promedio|concentr/i, IoStatsChartOutline],
];

// Un tono por posición, para distinguir los indicadores de un vistazo.
const KPI_TONES = [
  "bg-six-vio/10 text-six-vio dark:bg-six-vio/25 dark:text-purple-200",
  "bg-orange-100 text-orange-700 dark:bg-orange-500/15 dark:text-orange-300",
  "bg-teal-100 text-teal-700 dark:bg-teal-500/15 dark:text-teal-300",
  "bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300",
  "bg-pink-100 text-pink-700 dark:bg-pink-500/15 dark:text-pink-300",
  "bg-sky-100 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300",
  "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300",
  "bg-rose-100 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300",
];

const kpiIcon = (label: string) =>
  KPI_ICONS.find(([pattern]) => pattern.test(label))?.[1] ?? IoPulseOutline;

const KpiDelta = ({ item }: { item: DashboardKpi }) => {
  if (item.change === undefined || item.previousValue === undefined) {
    return null;
  }

  const direction = item.change > 0 ? "up" : item.change < 0 ? "down" : "flat";
  const Icon =
    direction === "up"
      ? IoArrowUp
      : direction === "down"
        ? IoArrowDown
        : IoRemove;

  return (
    <span
      title={`Antes: ${numberFormat.format(item.previousValue)}${item.suffix ?? ""}`}
      className={clsx(
        "inline-flex shrink-0 items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[11px] font-bold leading-none",
        direction === "up" &&
          "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300",
        direction === "down" &&
          "bg-rose-100 text-rose-800 dark:bg-rose-500/15 dark:text-rose-300",
        direction === "flat" && "bg-six-ink/5 text-six-mut dark:bg-white/5",
      )}
    >
      <Icon size={11} aria-hidden="true" />
      <span className="sr-only">
        {direction === "up"
          ? "Subió"
          : direction === "down"
            ? "Bajó"
            : "Sin cambio"}
      </span>
      {numberFormat.format(Math.abs(item.change))}%
    </span>
  );
};

// Indicadores compactos: icono, nombre, valor y variación en una sola fila.
// La aclaración (hint) y el valor anterior quedan en el tooltip.
export const AdminDashboardKpis = ({ items }: { items: DashboardKpi[] }) => (
  <div className="grid grid-cols-2 gap-2 sm:gap-3 md:grid-cols-3 xl:grid-cols-6">
    {items.map((item, index) => {
      const Icon = kpiIcon(item.label);

      return (
        <article
          key={item.label}
          title={item.hint}
          style={{ animationDelay: `${index * 40}ms` }}
          className={clsx(
            adminCardClass,
            "flex min-w-0 items-center gap-2.5 rounded-xl px-3 py-2.5 motion-safe:animate-six-up",
          )}
        >
          <span
            aria-hidden="true"
            className={clsx(
              "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg",
              KPI_TONES[index % KPI_TONES.length],
            )}
          >
            <Icon size={18} />
          </span>
          <div className="min-w-0 flex-1">
            <p className="line-clamp-2 text-[11px] font-medium leading-tight text-six-mut">
              {item.label}
            </p>
            <p className="mt-0.5 flex items-center gap-1.5">
              <span className="text-xl font-bold leading-none tracking-tight text-six-ink tabular-nums">
                {numberFormat.format(item.value)}
                {item.suffix && (
                  <span className="text-sm font-semibold text-six-mut">
                    {item.suffix}
                  </span>
                )}
              </span>
              <KpiDelta item={item} />
            </p>
          </div>
        </article>
      );
    })}
  </div>
);
