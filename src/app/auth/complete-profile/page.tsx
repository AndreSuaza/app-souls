import { auth } from "@/auth";
import { CompleteGoogleProfileForm } from "@/components/auth/CompleteGoogleProfileForm";
import { findSimulatorProfileTicket } from "@/lib/simulator-google-oauth";
import { sanitizeAuthCallbackUrl } from "@/utils/auth-callback";
import { AuthShell } from "@/components/auth/AuthShell";
import { redirect } from "next/navigation";

interface Props {
  searchParams: Promise<{ callbackUrl?: string; simulatorTicket?: string }>;
}

export default async function CompleteProfilePage({ searchParams }: Props) {
  const params = await searchParams;
  const simulatorTicket = params.simulatorTicket?.trim();
  if (simulatorTicket) {
    const ticket = await findSimulatorProfileTicket(simulatorTicket);
    if (!ticket?.userId || !ticket.user || ticket.user.profileCompleted) {
      redirect("/auth/login?error=GoogleProfileTicketInvalid");
    }

    return (
      <AuthShell
        title="Completa tu registro"
        tag="Último paso"
        description="Elige el nickname que usarás en Souls In Xtinction."
      >
        <CompleteGoogleProfileForm
          callbackUrl="/"
          initialLastname={ticket.user.lastname ?? ""}
          initialName={ticket.user.name ?? ""}
          simulatorTicket={simulatorTicket}
        />
      </AuthShell>
    );
  }

  const session = await auth();
  if (!session?.user?.idd) redirect("/auth/session/refresh");

  const callbackUrl = sanitizeAuthCallbackUrl(
    params.callbackUrl,
  );
  if (session.user.profileCompleted !== false) {
    // La cookie puede seguir marcando el perfil como incompleto.
    redirect(
      `/auth/session/refresh?callbackUrl=${encodeURIComponent(callbackUrl)}`,
    );
  }

  return (
    <AuthShell
      title="Completa tu registro"
      tag="Último paso"
      description="Elige el nickname que usarás en Souls In Xtinction."
    >
      <CompleteGoogleProfileForm
        callbackUrl={callbackUrl}
        initialLastname={session.user.lastname ?? ""}
        initialName={session.user.name ?? ""}
      />
    </AuthShell>
  );
}
