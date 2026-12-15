import { prisma } from "@/lib/prisma";

const SIMULATOR_CHANNEL_HEADER = "x-simulator-channel";
const SIMULATOR_CREATORS_CHANNEL = "creators";

// El acceso creators solo existe donde se activa de forma explícita (dev y
// local). En producción el rol no se puede asignar ni da acceso.
export function isSimulatorCreatorsEnabled() {
  return process.env.SIMULATOR_CREATORS_ENABLED?.trim().toLowerCase() === "true";
}

export class SimulatorCreatorAccessDeniedError extends Error {
  constructor() {
    super("Tu cuenta no está habilitada como creador.");
    this.name = "SimulatorCreatorAccessDeniedError";
  }
}

// Consulta el rol en cada validación: el token guarda el rol del momento del
// login y no reflejaría un cambio posterior.
async function hasSimulatorCreatorAccess(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { role: true, status: true },
  });
  return (
    user?.status === "active" &&
    (user.role === "admin" || user.role === "creator")
  );
}

export async function requireSimulatorCreatorAccess(request: Request, userId: string) {
  const channel = request.headers.get(SIMULATOR_CHANNEL_HEADER)?.trim().toLowerCase();
  if (channel !== SIMULATOR_CREATORS_CHANNEL) return;

  if (!isSimulatorCreatorsEnabled() || !(await hasSimulatorCreatorAccess(userId))) {
    throw new SimulatorCreatorAccessDeniedError();
  }
}
