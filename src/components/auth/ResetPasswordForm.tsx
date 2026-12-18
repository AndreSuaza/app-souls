"use client";

import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import clsx from "clsx";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { AiOutlineEye, AiOutlineEyeInvisible } from "react-icons/ai";
import { MdCheckCircle, MdError } from "react-icons/md";
import { resetPassword } from "@/actions/auth/reset-password";

interface Props {
  token: string;
}

interface ResetPasswordFormValues {
  password: string;
  confirm: string;
}

export const ResetPasswordForm = ({ token }: Props) => {
  const router = useRouter();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ResetPasswordFormValues>();

  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const [showPassword, setShowPassword] = useState(false);

  const onSubmit = ({ password, confirm }: ResetPasswordFormValues) => {
    setErrorMsg(null);

    if (password !== confirm) {
      setErrorMsg("Las contraseñas no coinciden.");
      return;
    }

    startTransition(async () => {
      const resp = await resetPassword(token, password);

      if (!resp.success) {
        setErrorMsg(resp.message ?? "Error al restablecer la contraseña.");
      } else {
        setSuccessMsg("Contraseña restablecida correctamente. Redirigiendo...");

        setTimeout(() => {
          router.push("/auth/login");
        }, 1800);
      }
    });
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">

      {successMsg && (
        <div className="flex items-center gap-2 text-green-600 text-xs my-2 px-2 py-2 bg-emerald-500/10 border border-emerald-500/30 rounded-xl">
          <MdCheckCircle size={18} />
          <span>{successMsg}</span>
        </div>
      )}

      {!successMsg && errorMsg && (
        <div className="flex items-center gap-2 text-red-500 text-xs my-2 px-2 py-2 bg-red-500/10 border border-red-500/30 rounded-xl">
          <MdError size={18} />
          <span>{errorMsg}</span>
        </div>
      )}

      <div className="flex flex-col">
        <label
          htmlFor="password"
          className="text-sm font-semibold text-six-mut"
        >
          Nueva contraseña
        </label>
        <div className="relative mt-2">
          <input
            type={showPassword ? "text" : "password"}
            placeholder={String.fromCharCode(8226).repeat(8)}
            disabled={isPending}
            className={clsx(
              "w-full px-4 py-3 border rounded-2xl bg-six-paper text-six-ink placeholder:text-six-mut/70 pr-12 outline-none transition focus:border-six-vio focus:ring-2 focus:ring-six-vio/40",
              {
                "border-red-500": errors.password,
                "border-six-ink/15": !errors.password,
              }
            )}
            {...register("password", {
              required: "La contraseña es obligatoria.",
              minLength: {
                value: 8,
                message: "Debe tener al menos 8 caracteres.",
              },
              validate: {
                hasUpper: (v) =>
                  /[A-Z]/.test(v) || "Debe contener una mayúscula.",
                hasNumber: (v) =>
                  /\d.*\d/.test(v) || "Debe contener al menos dos números.",
                hasSpecial: (v) =>
                  /[!@#$%^&*(),.?\":{}|<>]/.test(v) ||
                  "Debe contener un caracter especial.",
              },
            })}
          />

          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            className="absolute right-3 inset-y-0 flex items-center text-six-mut"
            aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
          >
            {showPassword ? (
              <AiOutlineEyeInvisible size={22} />
            ) : (
              <AiOutlineEye size={22} />
            )}
          </button>
        </div>

        {errors.password && (
          <div className="flex items-center gap-1 text-red-500 text-xs mt-1">
            <MdError size={14} />
            <span>{errors.password.message}</span>
          </div>
        )}
      </div>

      <div className="flex flex-col">
        <label
          htmlFor="confirm"
          className="text-sm font-semibold text-six-mut"
        >
          Confirmar contraseña
        </label>
        <div className="relative mt-2">
          <input
            type={showPassword ? "text" : "password"}
            placeholder={String.fromCharCode(8226).repeat(8)}
            disabled={isPending}
            className={clsx(
              "w-full px-4 py-3 border rounded-2xl bg-six-paper text-six-ink placeholder:text-six-mut/70 pr-12 outline-none transition focus:border-six-vio focus:ring-2 focus:ring-six-vio/40",
              {
                "border-red-500": errors.confirm,
                "border-six-ink/15": !errors.confirm,
              }
            )}
            {...register("confirm", {
              required: "La confirmacion es obligatoria.",
            })}
          />

          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            className="absolute right-3 inset-y-0 flex items-center text-six-mut"
            aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
          >
            {showPassword ? (
              <AiOutlineEyeInvisible size={22} />
            ) : (
              <AiOutlineEye size={22} />
            )}
          </button>
        </div>

        {errors.confirm && (
          <div className="flex items-center gap-1 text-red-500 text-xs mt-1">
            <MdError size={14} />
            <span>{errors.confirm.message}</span>
          </div>
        )}
      </div>

      <button
        disabled={isPending || !!successMsg}
        className={clsx(
          "mt-3 h-12 rounded-full text-base font-bold tracking-tight transition duration-200 inline-flex items-center justify-center gap-2",
          {
            "bg-six-yel text-six-night shadow-six-btn hover:-translate-y-0.5 active:translate-y-1 active:shadow-none":
              !successMsg && !isPending,
            "bg-six-ink/10 text-six-mut": isPending || successMsg,
          }
        )}
        aria-busy={isPending}
      >
        {isPending && (
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-six-night border-t-transparent" />
        )}
        {isPending ? "Guardando..." : "Restablecer contraseña"}
      </button>

      <Link
        href="/auth/login"
        className="mt-0.5 text-center text-sm font-semibold text-six-mut"
      >
        Volver al inicio de sesión
      </Link>
    </form>
  );
};
