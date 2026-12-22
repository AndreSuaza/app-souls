"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import Image from "next/image";
import clsx from "clsx";
import {
  AdminModal,
  modalDangerButtonClass,
  modalEmptyClass,
  modalLabelClass,
  modalPrimaryButtonClass,
  modalSecondaryButtonClass,
  modalSectionTitleClass,
} from "@/components/admin/ui/AdminModal";
import {
  adminCardClass,
  adminFieldClass,
} from "@/components/admin/ui/admin-styles";
import {
  adjustUserVictoryPointsAction,
  bulkAdjustUserVictoryPointsAction,
  bulkGrantAdminUserCardAction,
  getAdminUserCardOwnershipAction,
  grantAdminUserCardAction,
  getAdminUsersAction,
  revokeAdminUserCardAction,
  getUserPvAdjustmentsAction,
  resendAdminVerificationEmailAction,
  sendAdminPasswordResetEmailAction,
  setAdminUserActiveStatusAction,
  updateAdminUserRoleStatusAction,
  type AdminUserListItem,
  type UserPvAdjustmentLog,
} from "@/actions";
import { PaginationLine } from "@/components/ui/pagination/paginationLine";
import { useBodyScrollLock } from "@/hooks/useBodyScrollLock";
import { cardImageBlurDataURL } from "@/models/images.models";
import { useAlertConfirmationStore, useToastStore, useUIStore } from "@/store";
import { resolveCardImageUrl } from "@/utils/card-image";
import {
  IoAddCircleOutline,
  IoArrowForwardOutline,
  IoCheckmarkCircle,
  IoCreateOutline,
  IoEyeOutline,
  IoGiftOutline,
  IoRemoveCircleOutline,
  IoSearchOutline,
} from "react-icons/io5";

const BULK_PV_MAX_USERS = 100;

type RoleValue = "all" | "player" | "admin" | "store" | "news" | "creator";
type StatusValue = "all" | "active" | "inactive" | "banned";
type PerPageValue = 10 | 20 | 50 | 100;
type BulkPvOperation = "add" | "subtract";
type OrderValue =
  | "recent"
  | "oldest"
  | "name-asc"
  | "name-desc"
  | "pv-desc"
  | "pv-asc"
  | "elo-desc"
  | "elo-asc";

const ROLE_OPTIONS: Array<{ value: RoleValue; label: string }> = [
  { value: "all", label: "Todos los roles" },
  { value: "player", label: "Jugador" },
  { value: "admin", label: "Admin" },
  { value: "store", label: "Tienda" },
  { value: "news", label: "Noticias" },
  { value: "creator", label: "Creador" },
];

const STATUS_OPTIONS: Array<{ value: StatusValue; label: string }> = [
  { value: "all", label: "Todos los estados" },
  { value: "active", label: "Activo" },
  { value: "inactive", label: "Inactivo" },
  { value: "banned", label: "Baneado" },
];

const ORDER_OPTIONS: Array<{ value: OrderValue; label: string }> = [
  { value: "recent", label: "Más recientes" },
  { value: "oldest", label: "Más antiguos" },
  { value: "name-asc", label: "Nombre A-Z" },
  { value: "name-desc", label: "Nombre Z-A" },
  { value: "pv-desc", label: "Mas PV" },
  { value: "pv-asc", label: "Menos PV" },
  { value: "elo-desc", label: "Mas ELO" },
  { value: "elo-asc", label: "Menos ELO" },
];

const PER_PAGE_OPTIONS: Array<{ value: PerPageValue; label: string }> = [
  { value: 10, label: "10 por página" },
  { value: 20, label: "20 por página" },
  { value: 50, label: "50 por página" },
  { value: 100, label: "100 por página" },
];

const roleLabels: Record<string, string> = {
  player: "Jugador",
  admin: "Admin",
  store: "Tienda",
  news: "Noticias",
  creator: "Creador",
};

const statusLabels: Record<string, string> = {
  active: "Activo",
  inactive: "Inactivo",
  banned: "Baneado",
};

const statusClasses: Record<string, string> = {
  active:
    "bg-emerald-50 text-emerald-700 ring-emerald-200 dark:bg-emerald-900/30 dark:text-emerald-200 dark:ring-emerald-500/30",
  inactive:
    "bg-six-ink/5 text-six-mut ring-slate-200 dark:bg-slate-800/60 dark:ring-slate-600/30",
  banned:
    "bg-red-50 text-red-700 ring-red-200 dark:bg-red-900/30 dark:text-red-200 dark:ring-red-500/30",
};

const formatDate = (value: string) =>
  new Intl.DateTimeFormat("es-CO", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));

const getSafeErrorMessage = (error: unknown, fallback: string) => {
  if (!(error instanceof Error)) return fallback;
  const message = error.message.trim();
  if (!message || message.startsWith("[") || message.length > 180)
    return fallback;
  return message;
};

const getDisplayName = (user: AdminUserListItem) => {
  const fullName = [user.name, user.lastname].filter(Boolean).join(" ").trim();
  return fullName || user.nickname;
};

type UserDetailModalProps = {
  user: AdminUserListItem;
  history: UserPvAdjustmentLog[];
  historyLoading: boolean;
  saving: boolean;
  onClose: () => void;
  roleOptions: typeof ROLE_OPTIONS;
  onSave: (role: string, status: string) => void;
  onAdjustPv: () => void;
  onSetActiveStatus: (active: boolean) => void;
  onSendPasswordReset: () => void;
  onResendVerification: () => void;
};

type UserCardOwnershipItem = Awaited<
  ReturnType<typeof getAdminUserCardOwnershipAction>
>[number];

const pluralizeUsers = (count: number) =>
  `${count} usuario${count === 1 ? "" : "s"}`;

// Lista compacta de los usuarios sobre los que actúa una acción masiva.
const SelectedUsersSummary = ({
  users,
  max,
}: {
  users: AdminUserListItem[];
  max?: number;
}) => (
  <section className="rounded-xl border border-slate-200 bg-six-paper p-3 dark:border-tournament-dark-border">
    <div className="flex items-center justify-between gap-3">
      <h3 className={modalSectionTitleClass}>Se aplicará a</h3>
      <span className="text-xs tabular-nums text-six-mut">
        {pluralizeUsers(users.length)}
        {max ? ` · máximo ${max}` : ""}
      </span>
    </div>
    {users.length > 0 ? (
      <ul className="mt-2 flex max-h-24 flex-wrap gap-1.5 overflow-y-auto">
        {users.map((user) => (
          <li
            key={user.id}
            title={`${getDisplayName(user)}${user.email ? ` · ${user.email}` : ""}`}
            className="rounded-full border border-slate-200 bg-six-surface px-2.5 py-1 text-xs font-medium text-six-ink dark:border-tournament-dark-border"
          >
            {user.nickname}
          </li>
        ))}
      </ul>
    ) : (
      <p className="mt-2 text-sm text-six-mut">
        No hay usuarios seleccionados. Márcalos en la lista primero.
      </p>
    )}
  </section>
);

type DetailTab = "account" | "cards" | "pv";

const DETAIL_TABS: Array<{ value: DetailTab; label: string }> = [
  { value: "account", label: "Cuenta" },
  { value: "pv", label: "Puntos de victoria" },
  { value: "cards", label: "Cartas exclusivas" },
];

const AccountActionRow = ({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) => (
  <li className="flex flex-wrap items-center justify-between gap-3 px-3 py-2.5">
    <div className="min-w-0">
      <p className="text-sm font-medium text-six-ink">{title}</p>
      <p className="text-xs text-six-mut">{description}</p>
    </div>
    {children}
  </li>
);

const UserDetailModal = ({
  user,
  history,
  historyLoading,
  saving,
  roleOptions,
  onClose,
  onSave,
  onAdjustPv,
  onSetActiveStatus,
  onSendPasswordReset,
  onResendVerification,
}: UserDetailModalProps) => {
  const [tab, setTab] = useState<DetailTab>("account");
  const [role, setRole] = useState(user.role);
  const [status, setStatus] = useState(user.status);
  const [cardSearch, setCardSearch] = useState("");
  const [ownershipCards, setOwnershipCards] = useState<UserCardOwnershipItem[]>([]);
  const [ownershipLoading, setOwnershipLoading] = useState(false);
  const [ownershipSaving, setOwnershipSaving] = useState(false);
  const openConfirmation = useAlertConfirmationStore(
    (state) => state.openAlertConfirmation,
  );
  const showToast = useToastStore((state) => state.showToast);

  useEffect(() => {
    setRole(user.role);
    setStatus(user.status);
  }, [user]);

  const loadOwnershipCards = useCallback(async () => {
    try {
      setOwnershipLoading(true);
      const result = await getAdminUserCardOwnershipAction({
        userId: user.id,
        text: cardSearch,
        limit: 40,
      });
      setOwnershipCards(result);
    } catch (error) {
      showToast(getSafeErrorMessage(error, "No se pudieron cargar las cartas exclusivas."), "error");
    } finally {
      setOwnershipLoading(false);
    }
  }, [cardSearch, showToast, user.id]);

  useEffect(() => {
    const timeout = setTimeout(() => void loadOwnershipCards(), 300);
    return () => clearTimeout(timeout);
  }, [loadOwnershipCards]);

  const changeOwnership = (card: UserCardOwnershipItem) => {
    const action = card.owned ? revokeAdminUserCardAction : grantAdminUserCardAction;
    openConfirmation({
      text: card.owned ? "Revocar variante" : "Asignar variante",
      description: card.owned
        ? `La variante ${card.code} se reemplazará por su carta base en los mazos de ${user.nickname}.`
        : `Se habilitará la variante ${card.code} para ${user.nickname}.`,
      action: async () => {
        try {
          setOwnershipSaving(true);
          await action({ userId: user.id, cardId: card.id, note: "Gestion manual desde usuarios." });
          await loadOwnershipCards();
          return true;
        } catch (error) {
          showToast(getSafeErrorMessage(error, "No se pudo actualizar la propiedad."), "error");
          return false;
        } finally {
          setOwnershipSaving(false);
        }
      },
      onSuccess: () => showToast(card.owned ? "Variante revocada." : "Variante asignada.", "success"),
    });
  };

  const hasChanges = role !== user.role || status !== user.status;
  const canDeactivate = user.status === "active" && !user.isCurrentAdmin;
  const canActivate = user.status === "inactive";
  const canSendPasswordReset = Boolean(user.email) && user.status === "active";
  const canResendVerification = Boolean(user.email) && !user.emailVerified;
  const hasAccountActions =
    canDeactivate ||
    canActivate ||
    canSendPasswordReset ||
    canResendVerification;

  return (
    <AdminModal
      eyebrow="Usuario"
      title={user.nickname}
      description={
        <>
          <p className="truncate">
            {getDisplayName(user)} · {user.email ?? "Sin correo"}
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            <RoleBadge role={user.role} />
            <StatusBadge status={user.status} />
          </div>
        </>
      }
      closeLabel="Cerrar detalle de usuario"
      size="lg"
      onClose={onClose}
    >
      <div className="space-y-4">
        <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <MetricCard label="PV" value={user.victoryPoints} />
          <MetricCard label="ELO" value={user.eloPoints} />
          <MetricCard label="Torneos" value={user.tournamentsPlayed} />
          <MetricCard label="Partidas" value={user.matchesPlayed} />
        </dl>

        <div
          role="tablist"
          aria-label="Secciones del usuario"
          className="flex gap-1 overflow-x-auto border-b border-slate-200 [scrollbar-width:none] dark:border-tournament-dark-border [&::-webkit-scrollbar]:hidden"
        >
          {DETAIL_TABS.map((item) => (
            <button
              key={item.value}
              type="button"
              role="tab"
              aria-selected={tab === item.value}
              onClick={() => setTab(item.value)}
              className={clsx(
                "-mb-px whitespace-nowrap border-b-2 px-3 py-2 text-sm font-semibold transition",
                tab === item.value
                  ? "border-six-vio text-six-ink"
                  : "border-transparent text-six-mut hover:text-six-ink",
              )}
            >
              {item.label}
            </button>
          ))}
        </div>

        {tab === "account" && (
          <div className="space-y-5 sm:min-h-[17rem]">
            <section>
              <h3 className={modalSectionTitleClass}>Rol y estado</h3>
              <div className="mt-2 grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
                <label className={modalLabelClass}>
                  Rol
                  <select
                    value={role}
                    onChange={(event) => setRole(event.target.value)}
                    className={adminFieldClass}
                  >
                    {roleOptions.filter((item) => item.value !== "all").map(
                      (item) => (
                        <option key={item.value} value={item.value}>
                          {item.label}
                        </option>
                      ),
                    )}
                  </select>
                </label>

                <label className={modalLabelClass}>
                  Estado
                  <select
                    value={status}
                    onChange={(event) => setStatus(event.target.value)}
                    className={adminFieldClass}
                  >
                    {STATUS_OPTIONS.filter((item) => item.value !== "all").map(
                      (item) => (
                        <option key={item.value} value={item.value}>
                          {item.label}
                        </option>
                      ),
                    )}
                  </select>
                </label>

                <button
                  type="button"
                  disabled={!hasChanges || saving}
                  onClick={() => onSave(role, status)}
                  className={modalPrimaryButtonClass}
                >
                  Guardar
                </button>
              </div>
              {hasChanges && (
                <p className="mt-2 text-xs text-amber-600 dark:text-amber-300">
                  Tienes cambios sin guardar.
                </p>
              )}
              {user.isCurrentAdmin && (
                <p className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-700 dark:bg-amber-900/20 dark:text-amber-200">
                  No puedes quitarte el rol admin ni desactivar tu cuenta.
                </p>
              )}
            </section>

            <section>
              <h3 className={modalSectionTitleClass}>Acciones de cuenta</h3>
              {hasAccountActions ? (
                <ul className="mt-2 divide-y divide-slate-200 rounded-xl border border-slate-200 dark:divide-tournament-dark-border dark:border-tournament-dark-border">
                  {canSendPasswordReset && (
                    <AccountActionRow
                      title="Recuperar contraseña"
                      description="Envía al correo un enlace para restablecerla."
                    >
                      <button
                        type="button"
                        disabled={saving}
                        onClick={onSendPasswordReset}
                        className={modalSecondaryButtonClass}
                      >
                        Enviar enlace
                      </button>
                    </AccountActionRow>
                  )}
                  {canResendVerification && (
                    <AccountActionRow
                      title="Verificación de correo"
                      description="El correo aún no está verificado."
                    >
                      <button
                        type="button"
                        disabled={saving}
                        onClick={onResendVerification}
                        className={modalSecondaryButtonClass}
                      >
                        Reenviar correo
                      </button>
                    </AccountActionRow>
                  )}
                  {canActivate && (
                    <AccountActionRow
                      title="Activar cuenta"
                      description="La cuenta está inactiva."
                    >
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => onSetActiveStatus(true)}
                        className={modalSecondaryButtonClass}
                      >
                        Activar
                      </button>
                    </AccountActionRow>
                  )}
                  {canDeactivate && (
                    <AccountActionRow
                      title="Desactivar cuenta"
                      description="Queda inactiva hasta que la actives de nuevo."
                    >
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => onSetActiveStatus(false)}
                        className={modalDangerButtonClass}
                      >
                        Desactivar
                      </button>
                    </AccountActionRow>
                  )}
                </ul>
              ) : (
                <p className={clsx(modalEmptyClass, "mt-2")}>
                  No hay acciones disponibles para este usuario.
                </p>
              )}
              {!user.email && (
                <p className="mt-2 text-xs text-six-mut">
                  El usuario no tiene correo registrado.
                </p>
              )}
            </section>

            <p className="text-xs text-six-mut">
              Creado el {formatDate(user.createdAt)} · Actualizado el{" "}
              {formatDate(user.updatedAt)}
            </p>
          </div>
        )}

        {tab === "pv" && (
          <div className="space-y-3 sm:min-h-[17rem]">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-six-paper px-3 py-2.5 dark:border-tournament-dark-border">
              <div>
                <p className="text-xs text-six-mut">Saldo actual</p>
                <p className="text-lg font-semibold tabular-nums text-six-ink">
                  {user.victoryPoints} PV
                </p>
              </div>
              <button
                type="button"
                onClick={onAdjustPv}
                className={modalPrimaryButtonClass}
              >
                <IoCreateOutline className="h-4 w-4" aria-hidden="true" />
                Ajustar PV
              </button>
            </div>

            <h3 className={modalSectionTitleClass}>Ajustes manuales recientes</h3>
            {historyLoading && (
              <p className="text-sm text-six-mut">Cargando historial...</p>
            )}
            {!historyLoading && history.length === 0 && (
              <p className={modalEmptyClass}>
                Este usuario no tiene ajustes manuales registrados.
              </p>
            )}
            {!historyLoading && history.length > 0 && (
              <ul className="divide-y divide-slate-200 rounded-xl border border-slate-200 dark:divide-tournament-dark-border dark:border-tournament-dark-border">
                {history.map((item) => (
                  <li key={item.id} className="px-3 py-2.5">
                    <div className="flex items-center justify-between gap-3">
                      <p className="text-sm text-six-ink">
                        <span
                          className={clsx(
                            "font-semibold tabular-nums",
                            item.amount > 0
                              ? "text-emerald-600 dark:text-emerald-300"
                              : "text-red-600 dark:text-red-300",
                          )}
                        >
                          {item.amount > 0 ? "+" : ""}
                          {item.amount} PV
                        </span>
                        <span className="ml-2 text-xs tabular-nums text-six-mut">
                          {item.previousBalance} → {item.nextBalance}
                        </span>
                      </p>
                      <span className="text-xs text-six-mut">
                        {formatDate(item.createdAt)}
                      </span>
                    </div>
                    <p className="mt-1 text-sm text-six-ink">{item.reason}</p>
                    <p className="mt-0.5 text-xs text-six-mut">
                      Por{" "}
                      {item.admin.nickname ?? item.admin.email ?? item.admin.id}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        {tab === "cards" && (
          <div className="space-y-3 sm:min-h-[17rem]">
            <p className="text-sm text-six-mut">
              Las variantes asignadas se pueden usar en ambos laboratorios.
            </p>
            <div className="relative">
              <IoSearchOutline className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-six-mut" />
              <input
                type="search"
                aria-label="Buscar carta exclusiva"
                value={cardSearch}
                onChange={(event) => setCardSearch(event.target.value)}
                placeholder="Buscar por carta, código o IDD"
                className={clsx(adminFieldClass, "pl-8")}
              />
            </div>
            {ownershipLoading && (
              <p className="text-sm text-six-mut">Cargando variantes...</p>
            )}
            {!ownershipLoading && ownershipCards.length === 0 && (
              <p className={modalEmptyClass}>
                No hay variantes exclusivas configuradas.
              </p>
            )}
            {!ownershipLoading && ownershipCards.length > 0 && (
              <ul className="divide-y divide-slate-200 rounded-xl border border-slate-200 dark:divide-tournament-dark-border dark:border-tournament-dark-border">
                {ownershipCards.map((card) => (
                  <li
                    key={card.id}
                    className="flex items-center justify-between gap-3 px-3 py-2"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-six-ink">
                        {card.name}
                        {card.owned && (
                          <span className="ml-2 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-200">
                            Asignada
                          </span>
                        )}
                      </p>
                      <p className="truncate text-xs text-six-mut">
                        {card.code} · {card.product.name}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={ownershipSaving}
                      onClick={() => changeOwnership(card)}
                      className={clsx(
                        "shrink-0",
                        card.owned
                          ? modalDangerButtonClass
                          : modalSecondaryButtonClass,
                      )}
                    >
                      {card.owned ? "Revocar" : "Asignar"}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>
    </AdminModal>
  );
};

type PvAdjustmentModalProps = {
  user: AdminUserListItem;
  saving: boolean;
  onClose: () => void;
  onSubmit: (amount: number, reason: string) => void;
};

const PvModeToggle = ({
  mode,
  onChange,
}: {
  mode: BulkPvOperation;
  onChange: (mode: BulkPvOperation) => void;
}) => (
  <div
    role="radiogroup"
    aria-label="Tipo de ajuste"
    className="grid grid-cols-2 gap-1 rounded-lg bg-six-ink/5 p-1 dark:bg-white/5"
  >
    {(
      [
        { value: "add", label: "Sumar", Icon: IoAddCircleOutline },
        { value: "subtract", label: "Restar", Icon: IoRemoveCircleOutline },
      ] as const
    ).map(({ value, label, Icon }) => (
      <button
        key={value}
        type="button"
        role="radio"
        aria-checked={mode === value}
        onClick={() => onChange(value)}
        className={clsx(
          "inline-flex h-8 items-center justify-center gap-1.5 rounded-md text-sm font-semibold transition",
          mode === value
            ? "bg-six-surface text-six-ink shadow-sm"
            : "text-six-mut hover:text-six-ink",
        )}
      >
        <Icon className="h-4 w-4" aria-hidden="true" />
        {label}
      </button>
    ))}
  </div>
);

const PvAdjustmentModal = ({
  user,
  saving,
  onClose,
  onSubmit,
}: PvAdjustmentModalProps) => {
  const [mode, setMode] = useState<BulkPvOperation>("add");
  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState("");
  const numericAmount = Number(amount);
  const validAmount = Number.isInteger(numericAmount) && numericAmount > 0;
  const signedAmount = mode === "add" ? numericAmount : -numericAmount;
  const nextBalance = validAmount
    ? user.victoryPoints + signedAmount
    : user.victoryPoints;
  // El servidor rechaza saldos negativos; se avisa antes de enviar.
  const exceedsBalance = nextBalance < 0;
  const canSubmit =
    validAmount && !exceedsBalance && reason.trim().length >= 5;

  return (
    <AdminModal
      eyebrow="Ajuste de PV"
      title={user.nickname}
      description={getDisplayName(user)}
      closeLabel="Cerrar ajuste de PV"
      onClose={onClose}
      onSubmit={() => {
        if (!canSubmit) return;
        onSubmit(signedAmount, reason);
      }}
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className={modalSecondaryButtonClass}
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={!canSubmit || saving}
            className={modalPrimaryButtonClass}
          >
            {mode === "add" ? "Sumar" : "Restar"}
            {validAmount ? ` ${numericAmount} PV` : " PV"}
          </button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-six-paper px-4 py-3 dark:border-tournament-dark-border">
          <div>
            <p className="text-xs text-six-mut">Saldo actual</p>
            <p className="text-xl font-semibold tabular-nums text-six-ink">
              {user.victoryPoints} PV
            </p>
          </div>
          <IoArrowForwardOutline
            className="h-5 w-5 text-six-mut"
            aria-hidden="true"
          />
          <div className="text-right">
            <p className="text-xs text-six-mut">Saldo nuevo</p>
            <p
              className={clsx(
                "text-xl font-semibold tabular-nums",
                !validAmount && "text-six-mut",
                validAmount && exceedsBalance && "text-red-600 dark:text-red-300",
                validAmount &&
                  !exceedsBalance &&
                  (mode === "add"
                    ? "text-emerald-600 dark:text-emerald-300"
                    : "text-six-ink"),
              )}
            >
              {nextBalance} PV
            </p>
          </div>
        </div>

        <PvModeToggle mode={mode} onChange={setMode} />

        <label className={modalLabelClass}>
          Cantidad de PV
          <input
            type="number"
            min={1}
            step={1}
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
            className={adminFieldClass}
            placeholder="Ej: 10"
          />
          {exceedsBalance && (
            <span className="text-xs text-red-600 dark:text-red-300">
              El usuario solo tiene {user.victoryPoints} PV.
            </span>
          )}
        </label>

        <label className={modalLabelClass}>
          Motivo
          <textarea
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            className={clsx(adminFieldClass, "h-auto min-h-20 py-2")}
            placeholder="Ej: Corrección de un torneo mal reportado"
          />
          <span className="text-xs font-normal">
            Queda en la auditoría. Mínimo 5 caracteres.
          </span>
        </label>
      </div>
    </AdminModal>
  );
};

type BulkPvAdjustmentModalProps = {
  selectedUsers: AdminUserListItem[];
  operation: BulkPvOperation;
  amount: string;
  reason: string;
  saving: boolean;
  canSubmit: boolean;
  onClose: () => void;
  onAmountChange: (value: string) => void;
  onReasonChange: (value: string) => void;
  onSubmit: () => void;
};

const BulkPvAdjustmentModal = ({
  selectedUsers,
  operation,
  amount,
  reason,
  saving,
  canSubmit,
  onClose,
  onAmountChange,
  onReasonChange,
  onSubmit,
}: BulkPvAdjustmentModalProps) => {
  const targetCount = selectedUsers.length;
  const exceedsMaxUsers = targetCount > BULK_PV_MAX_USERS;
  const isSubtract = operation === "subtract";
  const numericAmount = Number(amount);
  const validAmount = Number.isInteger(numericAmount) && numericAmount > 0;
  const verb = isSubtract ? "Restar" : "Sumar";

  return (
    <AdminModal
      eyebrow="Ajuste masivo de PV"
      title={`${verb} PV a ${pluralizeUsers(targetCount)}`}
      description={
        isSubtract
          ? "Todos pierden la misma cantidad. Ningún saldo baja de 0 PV."
          : "Todos reciben la misma cantidad."
      }
      closeLabel="Cerrar ajuste masivo de PV"
      size="lg"
      onClose={onClose}
      onSubmit={() => {
        if (!canSubmit) return;
        onSubmit();
      }}
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className={modalSecondaryButtonClass}
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={!canSubmit || saving}
            className={clsx(
              modalPrimaryButtonClass,
              isSubtract && "!bg-red-600 hover:!bg-red-700",
            )}
          >
            {verb}
            {validAmount ? ` ${numericAmount} PV` : " PV"} a{" "}
            {pluralizeUsers(targetCount)}
          </button>
        </>
      }
    >
      <div className="space-y-4">
        <SelectedUsersSummary users={selectedUsers} max={BULK_PV_MAX_USERS} />

        {exceedsMaxUsers && (
          <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700 dark:border-red-500/30 dark:bg-red-900/20 dark:text-red-200">
            Solo puedes ajustar PV masivamente a un máximo de{" "}
            {BULK_PV_MAX_USERS} usuarios.
          </p>
        )}

        <div className="grid gap-3 sm:grid-cols-[140px_1fr]">
          <label className={modalLabelClass}>
            PV por usuario
            <input
              type="number"
              min={1}
              step={1}
              value={amount}
              onChange={(event) => onAmountChange(event.target.value)}
              className={adminFieldClass}
              placeholder="Ej: 10"
            />
          </label>

          <label className={modalLabelClass}>
            Motivo
            <input
              value={reason}
              onChange={(event) => onReasonChange(event.target.value)}
              className={adminFieldClass}
              placeholder={
                isSubtract
                  ? "Ej: Corrección de una recompensa duplicada"
                  : "Ej: Recompensa por evento regional"
              }
            />
          </label>
        </div>
        <p className="text-xs text-six-mut">
          El motivo queda en la auditoría de cada usuario. Mínimo 5 caracteres.
        </p>
      </div>
    </AdminModal>
  );
};

type BulkCardOwnershipModalProps = {
  selectedUsers: AdminUserListItem[];
  saving: boolean;
  onClose: () => void;
  onSubmit: (cardId: string, note: string) => void;
};

const BulkCardOwnershipModal = ({
  selectedUsers,
  saving,
  onClose,
  onSubmit,
}: BulkCardOwnershipModalProps) => {
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [cards, setCards] = useState<UserCardOwnershipItem[]>([]);
  const [selectedCard, setSelectedCard] = useState<UserCardOwnershipItem | null>(null);
  const [note, setNote] = useState("");
  const [searchLoading, setSearchLoading] = useState(false);
  const showToast = useToastStore((state) => state.showToast);
  const userId = selectedUsers[0]?.id;

  useEffect(() => {
    const timeout = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
    }, 300);

    return () => clearTimeout(timeout);
  }, [searchInput]);

  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    setSearchLoading(true);

    void getAdminUserCardOwnershipAction({
      userId,
      text: debouncedSearch,
      limit: 60,
    })
      .then((result) => {
        if (!cancelled) setCards(result);
      })
      .catch((error) => {
        if (!cancelled) {
          showToast(
            getSafeErrorMessage(error, "No se pudieron cargar las variantes."),
            "error",
          );
        }
      })
      .finally(() => {
        if (!cancelled) setSearchLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [debouncedSearch, showToast, userId]);

  const selectedCardImage = selectedCard
    ? resolveCardImageUrl(selectedCard)
    : "";

  return (
    <AdminModal
      eyebrow="Cartas exclusivas"
      title={`Regalar una carta a ${pluralizeUsers(selectedUsers.length)}`}
      description="Elige la carta y todos los usuarios seleccionados la desbloquean."
      closeLabel="Cerrar asignación de cartas"
      size="xl"
      onClose={onClose}
      onSubmit={() => {
        if (selectedCard && selectedUsers.length > 0) {
          onSubmit(selectedCard.id, note);
        }
      }}
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className={modalSecondaryButtonClass}
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={!selectedCard || saving || selectedUsers.length === 0}
            className={modalPrimaryButtonClass}
          >
            <IoGiftOutline className="h-4 w-4" aria-hidden="true" />
            Regalar carta
          </button>
        </>
      }
    >
      <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_200px]">
        <div className="min-w-0 space-y-4">
          <SelectedUsersSummary users={selectedUsers} />

          <section>
            <h3 className={modalSectionTitleClass}>Carta</h3>
            <div className="relative mt-2">
              <IoSearchOutline className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-six-mut" />
              <input
                type="search"
                aria-label="Buscar carta exclusiva"
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                placeholder="Buscar por nombre, código o IDD"
                autoComplete="off"
                className={clsx(adminFieldClass, "pl-8")}
              />
            </div>

            {/* La lista queda siempre visible: elegir es un clic y no tapa el resto. */}
            <div
              role="listbox"
              aria-label="Cartas exclusivas"
              className="mt-2 max-h-56 overflow-y-auto rounded-xl border border-slate-200 p-1 dark:border-tournament-dark-border"
            >
              {searchLoading ? (
                <p className="px-3 py-4 text-sm text-six-mut">
                  Buscando cartas...
                </p>
              ) : cards.length === 0 ? (
                <p className="px-3 py-4 text-sm text-six-mut">
                  No se encontraron cartas exclusivas.
                </p>
              ) : (
                cards.map((card) => {
                  const selected = selectedCard?.id === card.id;
                  const image = resolveCardImageUrl(card);
                  return (
                    <button
                      key={card.id}
                      type="button"
                      role="option"
                      aria-selected={selected}
                      onClick={() => setSelectedCard(selected ? null : card)}
                      className={clsx(
                        "flex w-full items-center gap-3 rounded-lg px-2 py-1.5 text-left transition",
                        selected
                          ? "bg-six-vio/10 ring-1 ring-inset ring-six-vio/40"
                          : "hover:bg-six-ink/5 dark:hover:bg-white/10",
                      )}
                    >
                      <span className="relative h-11 w-8 shrink-0 overflow-hidden rounded border border-slate-200 bg-six-paper dark:border-tournament-dark-border">
                        {image && (
                          <Image
                            src={image}
                            alt=""
                            fill
                            sizes="32px"
                            placeholder="blur"
                            blurDataURL={cardImageBlurDataURL}
                            className="object-cover"
                          />
                        )}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium text-six-ink">
                          {card.name}
                        </span>
                        <span className="block truncate text-xs text-six-mut">
                          {card.code} · {card.idd}
                        </span>
                      </span>
                      {selected && (
                        <IoCheckmarkCircle
                          className="h-5 w-5 shrink-0 text-six-vio"
                          aria-hidden="true"
                        />
                      )}
                    </button>
                  );
                })
              )}
            </div>
          </section>

          <label className={modalLabelClass}>
            Motivo (opcional)
            <input
              value={note}
              maxLength={160}
              onChange={(event) => setNote(event.target.value)}
              placeholder="Ej: Recompensa por evento"
              className={adminFieldClass}
            />
          </label>
        </div>

        <aside className="hidden md:block">
          <div className="relative aspect-[500/718] w-full overflow-hidden rounded-xl border border-slate-200 bg-six-paper dark:border-tournament-dark-border">
            {selectedCard && selectedCardImage ? (
              <Image
                src={selectedCardImage}
                alt={selectedCard.name}
                fill
                sizes="200px"
                placeholder="blur"
                blurDataURL={cardImageBlurDataURL}
                className="object-cover"
              />
            ) : (
              <p className="absolute inset-0 flex items-center justify-center p-4 text-center text-xs text-six-mut">
                {selectedCard
                  ? "Esta carta no tiene imagen."
                  : "Elige una carta para verla aquí."}
              </p>
            )}
          </div>
          {selectedCard && (
            <p className="mt-2 truncate text-center text-xs font-medium text-six-ink">
              {selectedCard.name}
            </p>
          )}
        </aside>
      </div>
    </AdminModal>
  );
};

const MetricCard = ({ label, value }: { label: string; value: number }) => (
  <div className="rounded-xl border border-slate-200 bg-six-paper px-3 py-2 dark:border-tournament-dark-border">
    <dt className="font-label text-[11px] uppercase tracking-[0.08em] text-six-mut">
      {label}
    </dt>
    <dd className="mt-0.5 text-lg font-semibold tabular-nums text-six-ink">
      {value}
    </dd>
  </div>
);

const RoleBadge = ({ role }: { role: string }) => (
  <span className="inline-flex rounded-full bg-six-vio/10 px-2.5 py-1 text-xs font-semibold text-six-vio ring-1 ring-purple-200 dark:bg-purple-900/30 dark:ring-purple-500/30">
    {roleLabels[role] ?? role}
  </span>
);

const StatusBadge = ({ status }: { status: string }) => (
  <span
    className={clsx(
      "inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ring-1",
      statusClasses[status] ?? statusClasses.inactive,
    )}
  >
    {statusLabels[status] ?? status}
  </span>
);

type UserActionsProps = {
  user: AdminUserListItem;
  onView: (user: AdminUserListItem) => void;
  onAdjustPv: (user: AdminUserListItem) => void;
};

const UserActions = ({ user, onView, onAdjustPv }: UserActionsProps) => (
  <div className="flex justify-end gap-2">
    <button
      type="button"
      onClick={(event) => {
        event.stopPropagation();
        onView(user);
      }}
      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-six-mut transition hover:border-six-vio hover:text-six-vio dark:border-tournament-dark-border"
    >
      <IoEyeOutline className="h-4 w-4" />
      Ver
    </button>
    <button
      type="button"
      onClick={(event) => {
        event.stopPropagation();
        onAdjustPv(user);
      }}
      className="inline-flex items-center gap-1 rounded-lg border border-amber-400/50 px-3 py-2 text-xs font-semibold text-amber-600 transition hover:bg-amber-50 dark:text-amber-200 dark:hover:bg-amber-900/20"
    >
      <IoCreateOutline className="h-4 w-4" />
      PV
    </button>
  </div>
);

export const AdminUsersManager = ({
  creatorRoleEnabled,
  headerAction,
}: {
  creatorRoleEnabled: boolean;
  // Acción de la cabecera que resuelve la página (depende del rol).
  headerAction?: ReactNode;
}) => {
  const roleOptions = creatorRoleEnabled
    ? ROLE_OPTIONS
    : ROLE_OPTIONS.filter((item) => item.value !== "creator");
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const openConfirmation = useAlertConfirmationStore(
    (state) => state.openAlertConfirmation,
  );
  const showLoading = useUIStore((state) => state.showLoading);
  const hideLoading = useUIStore((state) => state.hideLoading);
  const showToast = useToastStore((state) => state.showToast);
  const [users, setUsers] = useState<AdminUserListItem[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(1);
  const [queryInput, setQueryInput] = useState("");
  const [query, setQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState<RoleValue>("all");
  const [statusFilter, setStatusFilter] = useState<StatusValue>("all");
  const [order, setOrder] = useState<OrderValue>("recent");
  const [perPage, setPerPage] = useState<PerPageValue>(10);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedUser, setSelectedUser] = useState<AdminUserListItem | null>(
    null,
  );
  const [pvUser, setPvUser] = useState<AdminUserListItem | null>(null);
  const [history, setHistory] = useState<UserPvAdjustmentLog[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [selectedUserIds, setSelectedUserIds] = useState<string[]>([]);
  const [selectedUsersById, setSelectedUsersById] = useState<
    Record<string, AdminUserListItem>
  >({});
  const [bulkAmount, setBulkAmount] = useState("");
  const [bulkReason, setBulkReason] = useState("");
  const [bulkOperation, setBulkOperation] = useState<BulkPvOperation>("add");
  const [bulkSaving, setBulkSaving] = useState(false);
  const [bulkModalOpen, setBulkModalOpen] = useState(false);
  const [bulkCardModalOpen, setBulkCardModalOpen] = useState(false);
  const [bulkCardSaving, setBulkCardSaving] = useState(false);
  useBodyScrollLock(Boolean(selectedUser || pvUser || bulkModalOpen || bulkCardModalOpen));

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      setQuery(queryInput.trim());
      setPage(1);
    }, 300);

    return () => clearTimeout(timeoutId);
  }, [queryInput]);

  const loadUsers = useCallback(async () => {
    try {
      setError(null);
      showLoading("Cargando usuarios...");
      const result = await getAdminUsersAction({
        page,
        perPage,
        query,
        role: roleFilter,
        status: statusFilter,
        order,
      });

      setUsers(result.items);
      setTotalCount(result.totalCount);
      setTotalPages(result.totalPages);
      if (result.currentPage !== page) {
        setPage(result.currentPage);
      }
    } catch (error) {
      setError(
        getSafeErrorMessage(error, "No se pudieron cargar los usuarios."),
      );
    } finally {
      setLoading(false);
      hideLoading();
    }
  }, [
    hideLoading,
    order,
    page,
    perPage,
    query,
    roleFilter,
    showLoading,
    statusFilter,
  ]);

  useEffect(() => {
    loadUsers();

    return () => {
      hideLoading();
    };
  }, [loadUsers, hideLoading]);

  useEffect(() => {
    setSelectedUserIds([]);
    setSelectedUsersById({});
  }, [order, perPage, query, roleFilter, statusFilter]);

  const updateUserInList = (
    userId: string,
    patch: Partial<AdminUserListItem>,
  ) => {
    setUsers((current) =>
      current.map((user) =>
        user.id === userId ? { ...user, ...patch } : user,
      ),
    );
    setSelectedUser((current) =>
      current?.id === userId ? { ...current, ...patch } : current,
    );
    setPvUser((current) =>
      current?.id === userId ? { ...current, ...patch } : current,
    );
    setSelectedUsersById((current) => {
      const selectedUser = current[userId];
      if (!selectedUser) return current;

      return {
        ...current,
        [userId]: { ...selectedUser, ...patch },
      };
    });
  };

  const loadHistory = async (userId: string) => {
    try {
      setHistoryLoading(true);
      const result = await getUserPvAdjustmentsAction({ userId, limit: 10 });
      setHistory(result);
    } catch {
      setHistory([]);
    } finally {
      setHistoryLoading(false);
    }
  };

  const handleOpenUser = (user: AdminUserListItem) => {
    setSelectedUser(user);
    setHistory([]);
    void loadHistory(user.id);
  };

  const handleRoleStatusSave = (role: string, status: string) => {
    if (!selectedUser) return;

    const user = selectedUser;
    openConfirmation({
      text: "¿Confirmas el cambio de rol/estado?",
      description: `${user.nickname} quedara con rol "${roleLabels[role] ?? role}" y estado "${statusLabels[status] ?? status}".`,
      action: async () => {
        try {
          setSaving(true);
          const result = await updateAdminUserRoleStatusAction({
            userId: user.id,
            role,
            status,
          });
          updateUserInList(user.id, {
            role: result.user.role,
            status: result.user.status,
            updatedAt: result.user.updatedAt,
          });
          return true;
        } catch (error) {
          showToast(
            getSafeErrorMessage(error, "No se pudo actualizar el usuario."),
            "error",
          );
          return false;
        } finally {
          setSaving(false);
        }
      },
      onSuccess: () => {
        showToast("Usuario actualizado correctamente.", "success");
      },
    });
  };

  const handleSetActiveStatus = (active: boolean) => {
    if (!selectedUser) return;

    const user = selectedUser;
    openConfirmation({
      text: active ? "Confirmar activacion" : "Confirmar desactivacion",
      description: active
        ? `${user.nickname} podra iniciar sesión nuevamente.`
        : `${user.nickname} no podra iniciar sesión mientras este inactivo.`,
      action: async () => {
        try {
          setSaving(true);
          showLoading(
            active ? "Activando usuario..." : "Desactivando usuario...",
          );
          const result = await setAdminUserActiveStatusAction({
            userId: user.id,
            active,
          });
          updateUserInList(user.id, {
            status: result.user.status,
            updatedAt: result.user.updatedAt,
          });
          return true;
        } catch (error) {
          showToast(
            getSafeErrorMessage(
              error,
              active
                ? "No se pudo activar el usuario."
                : "No se pudo desactivar el usuario.",
            ),
            "error",
          );
          return false;
        } finally {
          setSaving(false);
          hideLoading();
        }
      },
      onSuccess: () => {
        showToast(
          active
            ? "Usuario activado correctamente."
            : "Usuario desactivado correctamente.",
          "success",
        );
      },
    });
  };

  const handleSendPasswordReset = () => {
    if (!selectedUser) return;

    const user = selectedUser;
    openConfirmation({
      text: "Enviar recuperación de contraseña",
      description: `Se enviara un correo de recuperación a ${user.email}.`,
      action: async () => {
        try {
          setSaving(true);
          showLoading("Enviando recuperación...");
          await sendAdminPasswordResetEmailAction({ userId: user.id });
          return true;
        } catch (error) {
          showToast(
            getSafeErrorMessage(
              error,
              "No se pudo enviar el correo de recuperación.",
            ),
            "error",
          );
          return false;
        } finally {
          setSaving(false);
          hideLoading();
        }
      },
      onSuccess: () => {
        showToast("Correo de recuperación enviado.", "success");
      },
    });
  };

  const handleResendVerification = () => {
    if (!selectedUser) return;

    const user = selectedUser;
    openConfirmation({
      text: "Reenviar verificacion",
      description: `Se enviara un correo de verificacion a ${user.email}.`,
      action: async () => {
        try {
          setSaving(true);
          showLoading("Enviando verificacion...");
          await resendAdminVerificationEmailAction({ userId: user.id });
          return true;
        } catch (error) {
          showToast(
            getSafeErrorMessage(
              error,
              "No se pudo reenviar el correo de verificacion.",
            ),
            "error",
          );
          return false;
        } finally {
          setSaving(false);
          hideLoading();
        }
      },
      onSuccess: () => {
        showToast("Correo de verificacion enviado.", "success");
      },
    });
  };

  const handlePvSubmit = async (amount: number, reason: string) => {
    if (!pvUser) return;

    try {
      setSaving(true);
      const result = await adjustUserVictoryPointsAction({
        userId: pvUser.id,
        amount,
        reason,
      });
      updateUserInList(pvUser.id, {
        victoryPoints: result.victoryPoints,
        updatedAt: result.updatedAt,
      });
      showToast("PV ajustados correctamente.", "success");
      setPvUser(null);
      if (selectedUser?.id === pvUser.id) {
        await loadHistory(pvUser.id);
      }
    } catch (error) {
      showToast(
        getSafeErrorMessage(error, "No se pudo ajustar el saldo de PV."),
        "error",
      );
    } finally {
      setSaving(false);
    }
  };

  const currentPageUserIds = useMemo(
    () => users.map((user) => user.id),
    [users],
  );
  const selectedUsersCount = selectedUserIds.length;
  const selectedUsersForBulkModal = useMemo(
    () =>
      selectedUserIds
        .map((userId) => selectedUsersById[userId])
        .filter((user): user is AdminUserListItem => Boolean(user)),
    [selectedUserIds, selectedUsersById],
  );
  const allCurrentPageSelected =
    currentPageUserIds.length > 0 &&
    currentPageUserIds.every((userId) => selectedUserIds.includes(userId));
  const bulkNumericAmount = Number(bulkAmount);
  const canSubmitBulk =
    selectedUsersCount > 0 &&
    selectedUsersCount <= BULK_PV_MAX_USERS &&
    Number.isInteger(bulkNumericAmount) &&
    bulkNumericAmount > 0 &&
    bulkReason.trim().length >= 5;

  const toggleUserSelection = (user: AdminUserListItem) => {
    if (
      !selectedUserIds.includes(user.id) &&
      selectedUserIds.length >= BULK_PV_MAX_USERS
    ) {
      showToast(
        `Solo puedes seleccionar hasta ${BULK_PV_MAX_USERS} usuarios.`,
        "error",
      );
      return;
    }

    setSelectedUserIds((current) =>
      current.includes(user.id)
        ? current.filter((id) => id !== user.id)
        : [...current, user.id],
    );
    setSelectedUsersById((current) => {
      if (current[user.id]) {
        const next = { ...current };
        delete next[user.id];
        return next;
      }

      return {
        ...current,
        [user.id]: user,
      };
    });
  };

  const toggleCurrentPageSelection = () => {
    const pageUserIdsToAdd = currentPageUserIds.filter(
      (userId) => !selectedUserIds.includes(userId),
    );

    if (
      !allCurrentPageSelected &&
      selectedUserIds.length + pageUserIdsToAdd.length > BULK_PV_MAX_USERS
    ) {
      showToast(
        `Solo puedes seleccionar hasta ${BULK_PV_MAX_USERS} usuarios.`,
        "error",
      );
      return;
    }

    setSelectedUserIds((current) => {
      if (allCurrentPageSelected) {
        return current.filter((id) => !currentPageUserIds.includes(id));
      }

      return Array.from(new Set([...current, ...currentPageUserIds]));
    });
    setSelectedUsersById((current) => {
      if (allCurrentPageSelected) {
        const next = { ...current };
        currentPageUserIds.forEach((userId) => {
          delete next[userId];
        });
        return next;
      }

      return users.reduce<Record<string, AdminUserListItem>>(
        (next, user) => ({
          ...next,
          [user.id]: user,
        }),
        current,
      );
    });
  };

  const handleBulkPvSubmit = () => {
    if (!canSubmitBulk) return;

    const userIds = [...selectedUserIds];
    const amount = bulkNumericAmount;
    const reason = bulkReason.trim();
    const operation = bulkOperation;
    if (userIds.length > BULK_PV_MAX_USERS) {
      showToast(
        `Solo puedes ajustar PV masivamente a ${BULK_PV_MAX_USERS} usuarios.`,
        "error",
      );
      return;
    }

    openConfirmation({
      text:
        operation === "subtract"
          ? "¿Confirmas la resta masiva de PV?"
          : "¿Confirmas la asignacion masiva de PV?",
      description:
        operation === "subtract"
          ? `Vas a restar hasta ${amount} PV a ${userIds.length} usuarios seleccionados. Los saldos no bajaran de 0 PV y la accion quedara registrada en el historial.`
          : `Vas a sumar ${amount} PV a ${userIds.length} usuarios seleccionados. Esta accion quedara registrada en el historial de cada usuario.`,
      action: async () => {
        try {
          setBulkSaving(true);
          const result = await bulkAdjustUserVictoryPointsAction({
            selection: { mode: "selected", userIds },
            operation,
            amount,
            reason,
          });

          showToast(
            operation === "subtract"
              ? `Se retiraron ${result.totalAdjusted} PV a ${result.affectedCount} usuarios.${
                  result.skippedCount > 0
                    ? ` ${result.skippedCount} ya estaban en 0 PV.`
                    : ""
                }`
              : `Se sumaron ${result.amount} PV a ${result.affectedCount} usuarios.`,
            "success",
          );
          setSelectedUserIds([]);
          setSelectedUsersById({});
          setBulkAmount("");
          setBulkReason("");
          setBulkOperation("add");
          setBulkModalOpen(false);
          await loadUsers();
          return true;
        } catch (error) {
          showToast(
            getSafeErrorMessage(
              error,
              "No se pudieron ajustar los PV masivos.",
            ),
            "error",
          );
          return false;
        } finally {
          setBulkSaving(false);
        }
      },
    });
  };

  const handleBulkCardSubmit = (cardId: string, note: string) => {
    const userIds = [...selectedUserIds];
    if (userIds.length === 0) return;
    openConfirmation({
      text: "¿Confirmas la asignacion de la variante?",
      description: `La variante se asignara a ${userIds.length} usuarios seleccionados.`,
      action: async () => {
        try {
          setBulkCardSaving(true);
          const result = await bulkGrantAdminUserCardAction({ userIds, cardId, note });
          setBulkCardModalOpen(false);
          showToast(`Variante asignada a ${result.affectedCount} usuarios.`, "success");
          return true;
        } catch (error) {
          showToast(getSafeErrorMessage(error, "No se pudo asignar la variante."), "error");
          return false;
        } finally {
          setBulkCardSaving(false);
        }
      },
    });
  };

  const filteredLabel = useMemo(
    () => `Mostrando ${users.length} de ${totalCount} usuarios`,
    [totalCount, users.length],
  );

  return (
    <section className="space-y-4">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-six-ink">
            Usuarios
          </h1>
          <p className="mt-0.5 text-sm text-six-mut">
            Gestiona roles, estados y ajustes manuales de PV con auditoría.
          </p>
        </div>
        {headerAction}
      </header>

      <div className="space-y-4">
        <div
          className={clsx(
            adminCardClass,
            "flex flex-wrap items-center gap-2 rounded-xl p-1.5",
          )}
        >
          <div className="relative min-w-[14rem] flex-[2]">
            <IoSearchOutline className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-six-mut" />
            <input
              type="search"
              aria-label="Buscar usuario"
              value={queryInput}
              onChange={(event) => setQueryInput(event.target.value)}
              className={clsx(adminFieldClass, "pl-8")}
              placeholder="Nickname, email, nombre o apellido"
            />
          </div>

            <FilterSelect
              label="Rol"
              value={roleFilter}
              options={roleOptions}
              onChange={(value) => {
                setRoleFilter(value as RoleValue);
                setPage(1);
              }}
            />
            <FilterSelect
              label="Estado"
              value={statusFilter}
              options={STATUS_OPTIONS}
              onChange={(value) => {
                setStatusFilter(value as StatusValue);
                setPage(1);
              }}
            />
            <FilterSelect
              label="Orden"
              value={order}
              options={ORDER_OPTIONS}
              onChange={(value) => {
                setOrder(value as OrderValue);
                setPage(1);
              }}
            />
            <FilterSelect
              label="Por página"
              value={perPage}
              options={PER_PAGE_OPTIONS}
              onChange={(value) => {
                setPerPage(Number(value) as PerPageValue);
                setPage(1);
              }}
            />
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs tabular-nums text-six-mut">
            {filteredLabel}
            {" · "}
            {selectedUsersCount > 0
              ? `${selectedUsersCount} seleccionado${selectedUsersCount === 1 ? "" : "s"}`
              : "marca usuarios para sumar o restar PV o regalar una carta"}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={selectedUsersCount === 0 || selectedUsersCount > BULK_PV_MAX_USERS}
              onClick={() => {
                setBulkOperation("add");
                setBulkModalOpen(true);
              }}
              aria-label="Asignar PV masivo"
              title="Asignar PV masivo"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-amber-500 px-3 text-sm font-semibold text-slate-950 transition hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <IoAddCircleOutline className="h-4 w-4" aria-hidden="true" />
              <span>Asignar</span>
            </button>
            <button
              type="button"
              disabled={selectedUsersCount === 0 || selectedUsersCount > BULK_PV_MAX_USERS}
              onClick={() => {
                setBulkOperation("subtract");
                setBulkModalOpen(true);
              }}
              aria-label="Restar PV masivo"
              title="Restar PV masivo"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-red-600 px-3 text-sm font-semibold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <IoRemoveCircleOutline className="h-4 w-4" aria-hidden="true" />
              <span>Restar</span>
            </button>
            <button
              type="button"
              disabled={selectedUsersCount === 0 || selectedUsersCount > BULK_PV_MAX_USERS}
              onClick={() => setBulkCardModalOpen(true)}
              aria-label="Asignar carta exclusiva"
              title="Asignar carta exclusiva"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-six-vio px-3 text-sm font-semibold text-white transition hover:bg-six-vio/90 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <IoGiftOutline className="h-4 w-4" aria-hidden="true" />
              <span>Carta</span>
            </button>
          </div>
        </div>

        {!loading && error && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-600 dark:border-red-500/30 dark:bg-red-900/20 dark:text-red-200">
            {error}
          </div>
        )}

        {!loading && !error && users.length === 0 && (
          <div className="rounded-xl border border-dashed border-slate-200 p-8 text-center text-sm text-six-mut dark:border-tournament-dark-border">
            No hay usuarios que coincidan con los filtros actuales.
          </div>
        )}

        {!error && users.length > 0 && (
          <>
            <div className="hidden overflow-x-auto rounded-2xl border border-slate-200 bg-six-surface dark:border-tournament-dark-border lg:block">
              <table className="w-full min-w-[1040px] divide-y divide-slate-200 dark:divide-tournament-dark-border">
                <thead className="bg-six-paper">
                  <tr>
                    <TableHead>
                      <input
                        type="checkbox"
                        checked={allCurrentPageSelected}
                        onChange={toggleCurrentPageSelection}
                        className="h-4 w-4 rounded border-slate-300 text-six-vio focus:ring-six-vio dark:border-tournament-dark-border"
                        aria-label="Seleccionar usuarios de esta página"
                      />
                    </TableHead>
                    <TableHead>Usuario</TableHead>
                    <TableHead>Rol</TableHead>
                    <TableHead>Estado</TableHead>
                    <TableHead>PV / ELO</TableHead>
                    <TableHead>Actividad</TableHead>
                    <TableHead>Actualizado</TableHead>
                    <TableHead className="text-right">Acciones</TableHead>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-tournament-dark-border">
                  {users.map((user) => (
                    <tr
                      key={user.id}
                      onClick={() => handleOpenUser(user)}
                      className={clsx(
                        "cursor-pointer bg-six-surface transition hover:bg-six-ink/5 dark:hover:bg-tournament-dark-muted/60",
                        selectedUser?.id === user.id &&
                          "bg-six-vio/10 dark:bg-tournament-dark-muted/80",
                      )}
                    >
                      <td className="px-4 py-4">
                        <input
                          type="checkbox"
                          checked={selectedUserIds.includes(user.id)}
                          onClick={(event) => event.stopPropagation()}
                          onChange={() => toggleUserSelection(user)}
                          className="h-4 w-4 rounded border-slate-300 text-six-vio focus:ring-six-vio dark:border-tournament-dark-border"
                          aria-label={`Seleccionar a ${user.nickname}`}
                        />
                      </td>
                      <td className="px-4 py-4">
                        <p className="font-semibold text-six-ink">
                          {user.nickname}
                        </p>
                        <p className="text-sm text-six-mut">
                          {getDisplayName(user)}
                        </p>
                        <p className="text-xs text-six-mut">
                          {user.email ?? "Sin correo"}
                        </p>
                      </td>
                      <td className="px-4 py-4">
                        <RoleBadge role={user.role} />
                      </td>
                      <td className="px-4 py-4">
                        <StatusBadge status={user.status} />
                      </td>
                      <td className="px-4 py-4 text-sm text-six-ink">
                        <p className="font-semibold text-amber-600 dark:text-amber-200">
                          {user.victoryPoints} PV
                        </p>
                        <p>{user.eloPoints} ELO</p>
                      </td>
                      <td className="px-4 py-4 text-sm text-six-ink">
                        <p>{user.tournamentsPlayed} torneos</p>
                        <p>{user.matchesPlayed} partidas</p>
                      </td>
                      <td className="px-4 py-4 text-sm text-six-mut">
                        {formatDate(user.updatedAt)}
                      </td>
                      <td className="px-4 py-4">
                        <UserActions
                          user={user}
                          onView={handleOpenUser}
                          onAdjustPv={setPvUser}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="grid gap-3 lg:hidden">
              {users.map((user) => (
                <article
                  key={user.id}
                  onClick={() => handleOpenUser(user)}
                  className={clsx(
                    "cursor-pointer rounded-2xl border border-slate-200 bg-six-surface p-4 transition hover:border-six-vio dark:border-tournament-dark-border dark:bg-white/5 dark:hover:border-purple-500/50",
                    selectedUser?.id === user.id &&
                      "border-six-vio/40 dark:border-purple-500/60",
                  )}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <input
                        type="checkbox"
                        checked={selectedUserIds.includes(user.id)}
                        onClick={(event) => event.stopPropagation()}
                        onChange={() => toggleUserSelection(user)}
                        className="mt-1 h-4 w-4 rounded border-slate-300 text-six-vio focus:ring-six-vio dark:border-tournament-dark-border"
                        aria-label={`Seleccionar a ${user.nickname}`}
                      />
                      <div>
                        <h3 className="font-semibold text-six-ink">
                          {user.nickname}
                        </h3>
                        <p className="text-sm text-six-mut">
                          {getDisplayName(user)}
                        </p>
                      </div>
                    </div>
                    <StatusBadge status={user.status} />
                  </div>
                  <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
                    <MetricCard label="PV" value={user.victoryPoints} />
                    <MetricCard label="ELO" value={user.eloPoints} />
                  </div>
                  <div className="mt-4 flex items-center justify-between gap-3">
                    <RoleBadge role={user.role} />
                    <UserActions
                      user={user}
                      onView={handleOpenUser}
                      onAdjustPv={setPvUser}
                    />
                  </div>
                </article>
              ))}
            </div>

            <PaginationLine
              totalPages={totalPages}
              currentPage={page}
              searchParams={searchParams}
              pathname={pathname}
              onPageChange={setPage}
              className="mt-8"
            />
          </>
        )}
      </div>

      {selectedUser && (
        <UserDetailModal
          roleOptions={roleOptions}
          user={selectedUser}
          history={history}
          historyLoading={historyLoading}
          saving={saving}
          onClose={() => setSelectedUser(null)}
          onSave={handleRoleStatusSave}
          onAdjustPv={() => setPvUser(selectedUser)}
          onSetActiveStatus={handleSetActiveStatus}
          onSendPasswordReset={handleSendPasswordReset}
          onResendVerification={handleResendVerification}
        />
      )}

      {pvUser && (
        <PvAdjustmentModal
          user={pvUser}
          saving={saving}
          onClose={() => setPvUser(null)}
          onSubmit={handlePvSubmit}
        />
      )}

      {bulkModalOpen && (
        <BulkPvAdjustmentModal
          selectedUsers={selectedUsersForBulkModal}
          operation={bulkOperation}
          amount={bulkAmount}
          reason={bulkReason}
          saving={bulkSaving}
          canSubmit={canSubmitBulk}
          onClose={() => setBulkModalOpen(false)}
          onAmountChange={setBulkAmount}
          onReasonChange={setBulkReason}
          onSubmit={handleBulkPvSubmit}
        />
      )}

      {bulkCardModalOpen && (
        <BulkCardOwnershipModal
          selectedUsers={selectedUsersForBulkModal}
          saving={bulkCardSaving}
          onClose={() => setBulkCardModalOpen(false)}
          onSubmit={handleBulkCardSubmit}
        />
      )}
    </section>
  );
};

type FilterSelectProps = {
  label: string;
  value: string | number;
  options: Array<{ value: string | number; label: string }>;
  onChange: (value: string) => void;
};

const FilterSelect = ({
  label,
  value,
  options,
  onChange,
}: FilterSelectProps) => (
  <select
    aria-label={label}
    title={label}
    value={value}
    onChange={(event) => onChange(event.target.value)}
    className={clsx(
      adminFieldClass,
      "min-w-[8rem] flex-1 sm:w-auto sm:max-w-[11rem] sm:flex-none",
    )}
  >
    {options.map((option) => (
      <option key={option.value} value={option.value}>
        {option.label}
      </option>
    ))}
  </select>
);

const TableHead = ({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) => (
  <th
    scope="col"
    className={clsx(
      "px-4 py-3 text-left font-label text-[11px] font-normal uppercase tracking-[0.08em] text-six-mut",
      className,
    )}
  >
    {children}
  </th>
);
