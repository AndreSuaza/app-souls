import clsx from "clsx";

export type AdminEnvironment = {
  kind: "production" | "development";
  database: string;
};

export const AdminEnvironmentBadge = ({
  environment,
  className,
}: {
  environment: AdminEnvironment;
  className?: string;
}) => (
  <span
    title={`Base de datos: ${environment.database}`}
    className={clsx(
      "inline-flex shrink-0 items-center rounded-full border px-2 py-0.5 font-label text-[11px] font-bold uppercase tracking-wide",
      environment.kind === "production"
        ? "border-rose-300 bg-rose-100 text-rose-800 dark:border-rose-400/40 dark:bg-rose-500/15 dark:text-rose-200"
        : "border-amber-300 bg-amber-100 text-amber-900 dark:border-amber-400/40 dark:bg-amber-500/15 dark:text-amber-200",
      className,
    )}
  >
    {environment.kind === "production" ? "Producción" : "Desarrollo"}
  </span>
);
