"use client";

import { useEffect, useState } from "react";
import {
  IoEyeOffOutline,
  IoEyeOutline,
  IoLockClosedOutline,
  IoShieldCheckmarkOutline,
} from "react-icons/io5";
import { changePassword, getPasswordStatus } from "@/actions";
import { useToastStore, useUIStore } from "@/store";
import { getErrorMessage } from "@/utils/error-message";

type PasswordFieldProps = {
  label: string;
  value: string;
  visible: boolean;
  onChange: (value: string) => void;
  onToggle: () => void;
};

const PasswordField = ({
  label,
  value,
  visible,
  onChange,
  onToggle,
}: PasswordFieldProps) => {
  return (
    <label className="block space-y-2">
      <span className="text-xs font-semibold text-six-mut">
        {label}
      </span>
      <span className="relative block">
        <IoLockClosedOutline className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-six-mut" />
        <input
          type={visible ? "text" : "password"}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder="********"
          className="w-full rounded-xl border border-six-ink/10 bg-six-surface px-10 py-3 pr-12 text-sm text-six-ink outline-none transition focus:border-six-vio focus:ring-2 focus:ring-six-vio/40"
        />
        <button
          type="button"
          onClick={onToggle}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-six-mut transition hover:text-six-mag"
          aria-label={visible ? "Ocultar contraseña" : "Mostrar contraseña"}
        >
          {visible ? (
            <IoEyeOffOutline className="h-5 w-5" />
          ) : (
            <IoEyeOutline className="h-5 w-5" />
          )}
        </button>
      </span>
    </label>
  );
};

type Props = {
  disabled?: boolean;
};

export const ProfileChangePasswordForm = ({ disabled = false }: Props) => {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [hasLocalPassword, setHasLocalPassword] = useState<boolean | null>(
    disabled ? false : null,
  );

  const showToast = useToastStore((state) => state.showToast);
  const showLoading = useUIStore((state) => state.showLoading);
  const hideLoading = useUIStore((state) => state.hideLoading);

  useEffect(() => {
    if (disabled) {
      setHasLocalPassword(false);
      return;
    }

    void getPasswordStatus().then((result) => {
      setHasLocalPassword(result.hasPassword);
    });
  }, [disabled]);

  const clearFields = () => {
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
    setShowCurrentPassword(false);
    setShowNewPassword(false);
    setShowConfirmPassword(false);
    setErrorMessage(null);
  };

  const handleSave = async () => {
    setErrorMessage(null);

    if (newPassword !== confirmPassword) {
      setErrorMessage("Las contraseñas no coinciden.");
      return;
    }

    showLoading("Actualizando contraseña...");
    try {
      const result = await changePassword({
        currentPassword,
        newPassword,
        confirmPassword,
      });

      if (!result.success) {
        const message = result.message ?? "No se pudo cambiar la contraseña.";
        setErrorMessage(message);
        showToast(message, "error");
        return;
      }

      showToast("Contraseña actualizada correctamente.", "success");
      clearFields();
    } catch (error) {
      const message = getErrorMessage(error, "No se pudo cambiar la contraseña.");
      setErrorMessage(message);
      showToast(message, "error");
    } finally {
      hideLoading();
    }
  };

  const hasPendingValues = Boolean(
    currentPassword || newPassword || confirmPassword,
  );
  const canSave =
    !disabled &&
    (hasLocalPassword === false || currentPassword.trim().length > 0) &&
    newPassword.trim().length > 0 &&
    confirmPassword.trim().length > 0;

  return (
    <section className="mx-auto w-full max-w-4xl rounded-2xl border border-six-ink/10 bg-six-surface p-6 shadow-six-soft">
      <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
        <div>
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-six-vio/10 text-six-mag">
            <IoShieldCheckmarkOutline className="h-6 w-6" />
          </div>
          <h3 className="mt-4 text-2xl font-semibold text-six-ink">
            Cambio de contraseña
          </h3>
          <p className="mt-2 text-sm text-six-mut">
            {hasLocalPassword === false
              ? "Define una contraseña local para tu cuenta."
              : "Ingresa tu contraseña actual y define la nueva contraseña."}
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {hasLocalPassword !== false && (
            <div className="md:col-span-2">
              <PasswordField
                label="Contraseña actual"
                value={currentPassword}
                visible={showCurrentPassword}
                onChange={setCurrentPassword}
                onToggle={() => setShowCurrentPassword((value) => !value)}
              />
            </div>
          )}
          <PasswordField
            label="Nueva contraseña"
            value={newPassword}
            visible={showNewPassword}
            onChange={setNewPassword}
            onToggle={() => setShowNewPassword((value) => !value)}
          />
          <PasswordField
            label="Confirmar contraseña"
            value={confirmPassword}
            visible={showConfirmPassword}
            onChange={setConfirmPassword}
            onToggle={() => setShowConfirmPassword((value) => !value)}
          />
        </div>

        <div className="rounded-xl border border-six-ink/10 bg-six-paper px-4 py-3 text-xs text-six-mut">
          Debe incluir mayúsculas, números y un símbolo especial.
        </div>

        {disabled && (
          <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-700 dark:border-amber-400/30 dark:bg-amber-500/10 dark:text-amber-100">
            Inicia sesión para cambiar la contraseña.
          </p>
        )}

        {errorMessage && (
          <p className="rounded-xl bg-red-100 px-4 py-3 text-sm text-red-700 dark:bg-red-500/15 dark:text-red-200">
            {errorMessage}
          </p>
        )}

        <div className="flex flex-wrap justify-start gap-3 border-t border-six-ink/10 pt-5">
          <button
            type="button"
            onClick={clearFields}
            disabled={!hasPendingValues}
            className="rounded-xl border border-six-ink/10 px-5 py-2 text-sm font-semibold text-six-mut transition hover:border-six-vio hover:text-six-mag disabled:cursor-not-allowed disabled:opacity-50"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={!canSave}
            className="rounded-full bg-six-yel px-5 py-2 text-sm font-semibold text-six-night transition hover:brightness-105 disabled:cursor-not-allowed disabled:bg-six-vio/10 disabled:text-six-mut"
          >
            Guardar
          </button>
        </div>
      </div>
    </section>
  );
};
