import moment from "moment";
import { Metadata } from "next";
import { AdminCommandPalette } from "@/components/admin/shell/AdminCommandPalette";
import type { AdminEnvironment } from "@/components/admin/shell/AdminEnvironmentBadge";
import { AdminModuleTabs } from "@/components/admin/shell/AdminModuleTabs";
import { AdminShellSidebar } from "@/components/admin/shell/AdminShellSidebar";
import { AdminShellTopbar } from "@/components/admin/shell/AdminShellTopbar";
import { ConfirmationModalHost } from "@/components/ui/modal/ConfirmationModalHost";
import { requireAdminPage } from "@/lib/admin-page-access";

export const metadata: Metadata = {
  title: "Administrador | Souls In Xtinction TCG",
  description:
    "Panel de administracion de Souls In Xtinction TCG para gestionar noticias, torneos, productos, tiendas y mazos del sistema.",
};

// Solo se expone el nombre de la base, nunca la URL: sirve para que quien
// administra sepa si está trabajando sobre producción.
const resolveAdminEnvironment = (): AdminEnvironment => {
  const url = process.env.DATABASE_URL ?? "";
  const database = url.split("?")[0].split("/").pop() || "desconocida";

  return {
    kind: database.toLowerCase() === "six2" ? "production" : "development",
    database,
  };
};

export default async function AdminLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const session = await requireAdminPage(["admin", "store", "news"]);
  moment.locale("es");

  const role = session.user.role ?? "";
  const userLabel = session.user.nickname ?? session.user.name ?? "";
  const environment = resolveAdminEnvironment();

  return (
    <>
      <div className="flex min-h-screen bg-six-paper font-display text-six-ink">
        <AdminShellSidebar role={role} />

        <div className="flex min-w-0 flex-1 flex-col">
          <AdminShellTopbar
            role={role}
            userLabel={userLabel}
            userImage={session.user.image}
            environment={environment}
          />
          <main className="min-w-0 flex-1 overflow-x-hidden px-4 py-6 sm:px-6 lg:px-8">
            <div className="mx-auto w-full max-w-[1440px]">
              <AdminModuleTabs role={role} />
              {children}
            </div>
          </main>
          <footer className="border-t border-slate-200 dark:border-tournament-dark-border px-4 py-4 text-center text-xs text-six-mut sm:px-6 lg:px-8">
            &copy; {new Date().getFullYear()} Souls In Xtinction. Todos los
            derechos reservados.
          </footer>
        </div>
      </div>
      <AdminCommandPalette role={role} />
      <ConfirmationModalHost />
    </>
  );
}
