import { getAdminSimulatorControlAction, getAdminSimulatorRoomsAction } from "@/actions/admin/simulator-admin.action";
import { SimulatorAdministration } from "@/components/admin/simulator/SimulatorAdministration";
import { requireAdminPage } from "@/lib/admin-page-access";

export default async function SimulatorAdministrationPage() {
  await requireAdminPage();
  try {
    const [control, rooms] = await Promise.all([
      getAdminSimulatorControlAction(),
      getAdminSimulatorRoomsAction(),
    ]);
    return <SimulatorAdministration initialControl={control} initialRooms={rooms} />;
  } catch (error) {
    return <SimulatorAdministration initialControl={null} initialRooms={null} initialError={error instanceof Error ? error.message : "No se pudo conectar con el simulador."} />;
  }
}
