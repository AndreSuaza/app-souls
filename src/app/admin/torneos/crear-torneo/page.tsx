import { CreateTournamentForm } from "@/components/tournaments/crear-torneo/CreateTournamentForm";
import { requireAdminPage } from "@/lib/admin-page-access";

export default async function CrearTorneoPage() {
  await requireAdminPage(["admin", "store"]);
  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight text-six-ink">
          Crear torneo
        </h1>
        <p className="mt-0.5 text-sm text-six-mut">
          Ingresa los detalles para configurar tu torneo.
        </p>
      </header>

      <CreateTournamentForm />
    </div>
  );
}
