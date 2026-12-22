"use client";

import {
  forceFinishAdminSimulatorRoomAction,
  getAdminSimulatorControlAction,
  getAdminSimulatorRoomsAction,
  type SimulatorAdminControl,
  type SimulatorAdminRoom,
  type SimulatorAdminRooms,
  updateAdminSimulatorControlAction,
} from "@/actions/admin/simulator-admin.action";
import { useAlertConfirmationStore, useToastStore } from "@/store";
import { useCallback, useState, useTransition } from "react";
import clsx from "clsx";
import {
  IoChevronForwardOutline,
  IoCreateOutline,
  IoEyeOutline,
  IoRefreshOutline,
  IoStopCircleOutline,
} from "react-icons/io5";
import {
  AdminModal,
  modalLabelClass,
  modalPrimaryButtonClass,
  modalSecondaryButtonClass,
} from "@/components/admin/ui/AdminModal";
import {
  adminCardClass,
  adminFieldClass,
} from "@/components/admin/ui/admin-styles";
import { useBodyScrollLock } from "@/hooks/useBodyScrollLock";

const outlineButtonClass =
  "inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-300 px-3 text-sm font-semibold text-six-ink transition hover:bg-six-ink/5 disabled:cursor-not-allowed disabled:opacity-60 dark:border-tournament-dark-border dark:hover:bg-white/10";
const primaryButtonClass =
  "inline-flex h-9 items-center gap-1.5 rounded-lg bg-six-vio px-3 text-sm font-semibold text-white transition hover:bg-six-vio/90 disabled:cursor-not-allowed disabled:opacity-60";

const defaultMessage =
  "El simulador está en mantenimiento. Las partidas en curso pueden continuar.";

type Props = {
  initialControl: SimulatorAdminControl | null;
  initialRooms: SimulatorAdminRooms | null;
  initialError?: string;
};

export function SimulatorAdministration({
  initialControl,
  initialRooms,
  initialError,
}: Props) {
  const [control, setControl] = useState(initialControl);
  const [rooms, setRooms] = useState<SimulatorAdminRoom[]>(
    initialRooms?.rooms ?? [],
  );
  const [message, setMessage] = useState(
    initialControl?.message ?? defaultMessage,
  );
  const [draftMessage, setDraftMessage] = useState(
    initialControl?.message ?? defaultMessage,
  );
  const [isMessageEditorOpen, setIsMessageEditorOpen] = useState(false);
  const [error, setError] = useState(initialError ?? "");
  const [isPending, startTransition] = useTransition();
  useBodyScrollLock(isMessageEditorOpen);
  const showToast = useToastStore((state) => state.showToast);
  const openConfirmation = useAlertConfirmationStore(
    (state) => state.openAlertConfirmation,
  );

  const refresh = useCallback(() => {
    startTransition(async () => {
      try {
        const [nextControl, nextRooms] = await Promise.all([
          getAdminSimulatorControlAction(),
          getAdminSimulatorRoomsAction(),
        ]);
        setControl(nextControl);
        setMessage(nextControl.message);
        setDraftMessage(nextControl.message);
        setRooms(nextRooms.rooms);
        setError("");
      } catch (refreshError) {
        const text =
          refreshError instanceof Error
            ? refreshError.message
            : "No se pudo actualizar el panel.";
        setError(text);
        showToast(text, "error");
      }
    });
  }, [showToast]);

  const saveControl = (
    mode: "normal" | "draining",
    nextMessage = message,
    onSaved?: () => void,
  ) =>
    new Promise<boolean>((resolve) => {
      startTransition(async () => {
        try {
          const nextControl = await updateAdminSimulatorControlAction({
            mode,
            message: nextMessage,
          });
          setControl(nextControl);
          setMessage(nextControl.message);
          setError("");
          showToast(
            mode === "draining" ? "Drenaje activado." : "Drenaje desactivado.",
            "success",
          );
          onSaved?.();
          refresh();
          resolve(true);
        } catch (saveError) {
          const text =
            saveError instanceof Error
              ? saveError.message
              : "No se pudo actualizar el control.";
          setError(text);
          showToast(text, "error");
          resolve(false);
        }
      });
    });

  const finishRoom = (room: SimulatorAdminRoom) => {
    openConfirmation({
      text: "¿Finalizar esta partida?",
      description: (
        <>
          La sala{" "}
          <strong>
            <em>{room.roomId}</em>
          </strong>{" "}
          se marcará como completada y ya no podrá continuar ni aceptar
          revancha.
        </>
      ),
      confirmText: "FINALIZAR",
      confirmPlaceholder: "FINALIZAR",
      action: async () => {
        try {
          await forceFinishAdminSimulatorRoomAction(room.roomId);
          return true;
        } catch (finishError) {
          showToast(
            finishError instanceof Error
              ? finishError.message
              : "No se pudo finalizar la partida.",
            "error",
          );
          return false;
        }
      },
      onSuccess: () => {
        showToast("Partida finalizada correctamente.", "success");
        refresh();
      },
    });
  };

  const isDraining = control?.mode === "draining";

  const confirmDrainChange = () => {
    const nextMode = isDraining ? "normal" : "draining";
    openConfirmation({
      text: isDraining ? "¿Desactivar el drenaje?" : "¿Activar el drenaje?",
      description: isDraining
        ? "Se volverán a permitir nuevas salas, búsquedas de partidas y revancha."
        : "Se bloquearán nuevas salas, búsquedas y revancha, pero las partidas iniciadas podrán continuar.",
      action: () => saveControl(nextMode),
    });
  };

  return (
    <section className="space-y-4">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-six-ink">
            Administración del simulador
          </h1>
          <p className="mt-0.5 text-sm text-six-mut">
            Prepara una actualización sin cortar las partidas que ya están en
            curso.
          </p>
        </div>
        <button
          type="button"
          onClick={refresh}
          disabled={isPending}
          className={outlineButtonClass}
        >
          <IoRefreshOutline
            className={clsx("h-4 w-4", isPending && "motion-safe:animate-spin")}
            aria-hidden="true"
          />
          Actualizar
        </button>
      </header>

      {error ? (
        <div className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-800 dark:border-amber-500/40 dark:bg-amber-900/20 dark:text-amber-200">
          {error}
        </div>
      ) : null}

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.1fr)_minmax(0,1.9fr)]">
        <section className={clsx(adminCardClass, "space-y-4 p-4 sm:p-5")}>
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-six-ink">
                Drenaje para actualizar
              </h2>
              <p className="mt-0.5 text-sm text-six-mut">
                Bloquea salas nuevas, búsquedas y revanchas. Las partidas
                iniciadas pueden terminar y reconectarse.
              </p>
            </div>
            <span
              className={clsx(
                "inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold",
                isDraining
                  ? "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-200"
                  : "bg-emerald-50 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300",
              )}
            >
              <span
                className={clsx(
                  "h-1.5 w-1.5 rounded-full",
                  isDraining ? "bg-amber-500" : "bg-emerald-500",
                )}
                aria-hidden="true"
              />
              {isDraining ? "Drenando" : "Normal"}
            </span>
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between gap-3">
              <h3 className="text-xs font-medium text-six-mut">
                Mensaje que ven los jugadores
              </h3>
              <button
                type="button"
                onClick={() => {
                  setDraftMessage(message);
                  setIsMessageEditorOpen(true);
                }}
                className="inline-flex items-center gap-1 text-xs font-semibold text-six-vio transition hover:underline"
              >
                <IoCreateOutline className="h-3.5 w-3.5" aria-hidden="true" />
                Editar
              </button>
            </div>
            <p className="min-h-[5.5rem] rounded-lg border border-slate-200 bg-six-paper px-3 py-2.5 text-sm leading-relaxed text-six-ink dark:border-tournament-dark-border">
              {message}
            </p>
            {message !== defaultMessage ? (
              <button
                type="button"
                disabled={isPending}
                onClick={() => {
                  setMessage(defaultMessage);
                  setDraftMessage(defaultMessage);
                  saveControl(control?.mode ?? "normal", defaultMessage);
                }}
                className="mt-1.5 text-xs font-medium text-six-mut transition hover:text-six-ink disabled:opacity-60"
              >
                Restaurar mensaje predeterminado
              </button>
            ) : null}
          </div>

          <div className="border-t border-slate-200 pt-4 dark:border-tournament-dark-border">
            <button
              type="button"
              disabled={isPending}
              onClick={confirmDrainChange}
              className={clsx(
                isDraining ? outlineButtonClass : primaryButtonClass,
                "w-full justify-center sm:w-auto",
              )}
            >
              {isDraining ? "Desactivar drenaje" : "Activar drenaje"}
            </button>
          </div>
        </section>

        <section className={clsx(adminCardClass, "p-4 sm:p-5")}>
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-six-ink">
                Partidas en curso
              </h2>
              <p className="mt-0.5 text-sm text-six-mut">
                Salas que deben terminar antes del despliegue.
              </p>
            </div>
            <span className="shrink-0 rounded-full bg-six-vio/10 px-2.5 py-1 text-xs font-semibold tabular-nums text-six-vio">
              {rooms.length} {rooms.length === 1 ? "sala" : "salas"}
            </span>
          </div>

          <div className="mt-4 space-y-2">
            {rooms.length === 0 ? (
              <p className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-sm text-six-mut dark:border-tournament-dark-border">
                No hay partidas activas en este momento.
              </p>
            ) : (
              rooms.map((room) => (
                <RoomCard
                  key={room.roomId}
                  room={room}
                  onFinish={() => finishRoom(room)}
                />
              ))
            )}
          </div>
        </section>
      </div>

      {isMessageEditorOpen ? (
        <AdminModal
          eyebrow="Simulador"
          title="Editar mensaje para jugadores"
          description="Se muestra cuando el simulador no acepta nuevas partidas."
          closeLabel="Cerrar editor de mensaje"
          onClose={() => setIsMessageEditorOpen(false)}
          onSubmit={() =>
            void saveControl(control?.mode ?? "normal", draftMessage, () =>
              setIsMessageEditorOpen(false),
            )
          }
          footer={
            <>
              <button
                type="button"
                disabled={isPending}
                onClick={() => setIsMessageEditorOpen(false)}
                className={modalSecondaryButtonClass}
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={isPending || !draftMessage.trim()}
                className={modalPrimaryButtonClass}
              >
                Guardar mensaje
              </button>
            </>
          }
        >
          <label className={modalLabelClass}>
            Mensaje
            <textarea
              autoFocus
              value={draftMessage}
              maxLength={300}
              onChange={(event) => setDraftMessage(event.target.value)}
              rows={5}
              className={clsx(adminFieldClass, "h-auto py-2 leading-relaxed")}
            />
            <span className="text-right text-xs font-normal tabular-nums">
              {draftMessage.length}/300
            </span>
          </label>
        </AdminModal>
      ) : null}
    </section>
  );
}

function RoomCard({
  room,
  onFinish,
}: {
  room: SimulatorAdminRoom;
  onFinish: () => void;
}) {
  const hasStarted =
    room.matchStatus !== "waitingForPlayers" && room.players.length >= 2;

  return (
    <details className="group rounded-xl border border-slate-200 bg-six-surface p-3 dark:border-tournament-dark-border">
      <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-3 [&::-webkit-details-marker]:hidden">
        <div className="flex min-w-0 items-center gap-2">
          <IoChevronForwardOutline
            className="h-4 w-4 shrink-0 text-six-mut transition group-open:rotate-90"
            aria-hidden="true"
          />
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-six-ink">
              {room.players.map((player) => player.nickname).join(" vs ") ||
                room.roomId}
            </p>
            <p className="mt-0.5 truncate text-xs text-six-mut">
              {formatMatchStatus(room.matchStatus)} ·{" "}
              {formatDate(room.createdAt)} · {room.roomId}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="rounded-full bg-six-ink/5 px-2.5 py-1 text-xs font-medium text-six-mut dark:bg-white/10">
            {room.matchMode === "bestOf3" ? "Mejor de 3" : "Mejor de 1"}
          </span>
          {hasStarted ? (
            <div
              className="flex items-center gap-1.5"
              role="group"
              aria-label="Acciones de la partida"
            >
              {room.spectatorUrl ? (
                <button
                  type="button"
                  title="Espectar partida en una nueva pestaña"
                  aria-label="Espectar partida en una nueva pestaña"
                  onClick={(event) => {
                    event.preventDefault();
                    event.stopPropagation();
                    window.open(
                      room.spectatorUrl,
                      "_blank",
                      "noopener,noreferrer",
                    );
                  }}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-300 text-six-ink transition hover:bg-six-ink/5 dark:border-tournament-dark-border dark:hover:bg-white/10"
                >
                  <IoEyeOutline className="h-4 w-4" aria-hidden="true" />
                </button>
              ) : null}
              <button
                type="button"
                title="Finalizar partida"
                aria-label="Finalizar partida"
                onClick={(event) => {
                  event.preventDefault();
                  event.stopPropagation();
                  onFinish();
                }}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-red-300 text-red-700 transition hover:bg-red-50 dark:border-red-500/40 dark:text-red-300 dark:hover:bg-red-900/30"
              >
                <IoStopCircleOutline className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          ) : null}
        </div>
      </summary>
      <div className="mt-3 space-y-3 border-t border-slate-200 pt-3 dark:border-tournament-dark-border">
        <div className="grid gap-2 sm:grid-cols-2">
          {room.players.map((player) => (
            <div
              key={player.userId}
              className="rounded-lg bg-six-paper p-3 text-sm"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="truncate font-semibold text-six-ink">
                  {player.nickname}
                </span>
                <span className="shrink-0 tabular-nums text-six-mut">
                  {player.lives} vidas
                </span>
              </div>
              <p className="mt-1 text-xs text-six-mut">
                {player.connectionStatus === "connected"
                  ? "Conectado"
                  : "Desconectado"}{" "}
                · {player.seat}
              </p>
            </div>
          ))}
        </div>
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-six-mut">
          <span>Fase: {room.phase}</span>
          <span>Espectadores: {room.spectatorCount}</span>
          <span>
            Entrada:{" "}
            {room.entryMode === "matchmaking" ? "Matchmaking" : "Manual"}
          </span>
        </div>
      </div>
    </details>
  );
}

function formatMatchStatus(status: SimulatorAdminRoom["matchStatus"]) {
  return {
    setup: "Preparación",
    mulligan: "Mulligan",
    inProgress: "En curso",
    waitingForPlayers: "Esperando jugadores",
    completed: "Finalizada",
  }[status];
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("es-CO", {
    dateStyle: "short",
    timeStyle: "short",
    timeZone: "America/Bogota",
  }).format(new Date(value));
}
