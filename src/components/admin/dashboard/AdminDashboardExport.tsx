"use client";

import { IoDownloadOutline } from "react-icons/io5";
import { adminGhostButtonClass } from "@/components/admin/ui/admin-styles";

export type DashboardExportSection = {
  title: string;
  columns: string[];
  rows: Array<Array<string | number>>;
};

// Excel en español separa columnas con punto y coma y espera coma decimal.
const formatCell = (value: string | number) => {
  const text =
    typeof value === "number" ? String(value).replace(".", ",") : value;
  return /[";\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};

const buildCsv = (sections: DashboardExportSection[]) =>
  sections
    .map((section) =>
      [
        formatCell(section.title),
        section.columns.map(formatCell).join(";"),
        ...section.rows.map((row) => row.map(formatCell).join(";")),
      ].join("\r\n"),
    )
    .join("\r\n\r\n");

// Exporta lo que ya está en pantalla: no vuelve a consultar el servidor.
export const AdminDashboardExport = ({
  fileName,
  sections,
}: {
  fileName: string;
  sections: DashboardExportSection[];
}) => {
  const download = () => {
    const blob = new Blob([`\uFEFF${buildCsv(sections)}`], {
      type: "text/csv;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${fileName}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <button
      type="button"
      onClick={download}
      disabled={sections.length === 0}
      title="Exportar a CSV"
      aria-label="Exportar a CSV"
      className={`${adminGhostButtonClass} border border-slate-300 disabled:opacity-50 dark:border-tournament-dark-border`}
    >
      <IoDownloadOutline size={16} aria-hidden="true" />
      CSV
    </button>
  );
};
