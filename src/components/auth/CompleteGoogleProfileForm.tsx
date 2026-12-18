"use client";

import {
  completeGoogleProfile,
  completeSimulatorGoogleProfile,
} from "@/actions";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

interface Props {
  callbackUrl: string;
  initialName: string;
  initialLastname: string;
  simulatorTicket?: string;
}

type ProfileCompletionResult = {
  success: boolean;
  message?: string;
  redirectUrl?: string;
};

export function CompleteGoogleProfileForm({
  callbackUrl,
  initialName,
  initialLastname,
  simulatorTicket,
}: Props) {
  const router = useRouter();
  const { update } = useSession();
  const [name, setName] = useState(initialName);
  const [lastname, setLastname] = useState(initialLastname);
  const [nickname, setNickname] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    startTransition(async () => {
      const result: ProfileCompletionResult = simulatorTicket
        ? await completeSimulatorGoogleProfile(simulatorTicket, {
            name,
            lastname,
            nickname,
          })
        : await completeGoogleProfile({ name, lastname, nickname });
      if (!result.success) {
        setError(result.message ?? "No se pudo completar el perfil.");
        return;
      }

      if (simulatorTicket && result.redirectUrl) {
        window.location.assign(result.redirectUrl);
        return;
      }

      await update({
        user: { name, lastname, nickname, profileCompleted: true },
      });
      router.replace(callbackUrl);
    });
  }

  return (
    <form className="mt-8 flex flex-col gap-4" onSubmit={handleSubmit}>
      {error ? (
        <p className="rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-600">
          {error}
        </p>
      ) : null}
      <label className="flex flex-col gap-1 text-sm font-semibold text-six-ink">
        Nombre
        <input
          className="rounded-2xl border border-six-ink/15 bg-six-paper px-4 py-3 text-six-ink outline-none focus:border-six-vio focus:ring-2 focus:ring-six-vio/40"
          maxLength={15}
          onChange={(event) => setName(event.target.value)}
          required
          value={name}
        />
      </label>
      <label className="flex flex-col gap-1 text-sm font-semibold text-six-ink">
        Apellido
        <input
          className="rounded-2xl border border-six-ink/15 bg-six-paper px-4 py-3 text-six-ink outline-none focus:border-six-vio focus:ring-2 focus:ring-six-vio/40"
          maxLength={15}
          onChange={(event) => setLastname(event.target.value)}
          required
          value={lastname}
        />
      </label>
      <label className="flex flex-col gap-1 text-sm font-semibold text-six-ink">
        Nickname
        <input
          className="rounded-2xl border border-six-ink/15 bg-six-paper px-4 py-3 text-six-ink outline-none focus:border-six-vio focus:ring-2 focus:ring-six-vio/40"
          maxLength={10}
          minLength={3}
          onChange={(event) => setNickname(event.target.value)}
          required
          value={nickname}
        />
      </label>
      <button
        className="mt-2 h-12 rounded-full bg-six-yel text-base font-bold tracking-tight text-six-night shadow-six-btn transition duration-200 hover:-translate-y-0.5 disabled:shadow-none disabled:cursor-not-allowed disabled:bg-six-ink/10 disabled:text-six-mut"
        disabled={isPending}
        type="submit"
      >
        {isPending ? "Guardando..." : "Completar registro"}
      </button>
    </form>
  );
}
