"use client";

import clsx from "clsx";
import Link from "next/link";
import { SubmitHandler, useForm } from "react-hook-form";
import { useState, useTransition } from "react";
import { AiOutlineEye, AiOutlineEyeInvisible } from "react-icons/ai";
import { MdError, MdCheckCircle } from "react-icons/md";
import { authenticate } from "@/actions";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { ButtonSocial } from "@/components/login/ButtonSocial";

type FormInputs = {
  email: string;
  password: string;
};

interface FormLoginProps {
  isVerified: boolean;
  callbackUrl?: string;
  authError?: string;
}

export const LoginForm = ({
  isVerified,
  callbackUrl,
  authError,
}: FormLoginProps) => {
  const googleAuthEnabled = process.env.NEXT_PUBLIC_ENABLE_GOOGLE_AUTH !== "false";
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormInputs>();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();
  const { update } = useSession();
  const [showPassword, setShowPassword] = useState(false);
  const authErrorMessage =
    authError === "GoogleEmailNotVerified"
      ? "Google no confirmó el correo de esta cuenta."
      : authError === "AccountInactive"
        ? "Tu cuenta está inactiva o bloqueada. Contacta con soporte."
        : authError === "GoogleSessionMissing"
          ? "No se pudo completar el inicio con Google. Intenta nuevamente."
          : null;

  const onSubmit: SubmitHandler<FormInputs> = async (data) => {
    startTransition(async () => {
      const resp = await authenticate(data);
      if (!resp.success && resp.message) {
        setError(resp.message);
      } else {
        await update();
        const nextUrl = callbackUrl && callbackUrl.trim() ? callbackUrl : "/";
        // Mantiene el flujo normal si no se recibe callbackUrl.
        router.push(nextUrl);
      }
    });
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
      {isVerified && (
        <div className="flex items-center gap-2 text-green-600 text-xs my-4 px-2 py-2 bg-emerald-500/10 border border-emerald-500/30 rounded-xl">
          <MdCheckCircle size={18} />
          <span>
            Correo electrónico verificado, ahora puedes iniciar sesión.
          </span>
        </div>
      )}

      {error && (
        <div className="flex items-center gap-2 text-red-500 text-xs my-4 px-2 py-2 bg-red-500/10 border border-red-500/30 rounded-xl">
          <MdError size={18} />
          <span>{error}</span>
        </div>
      )}

      {authErrorMessage && !error && (
        <div className="flex items-center gap-2 text-red-500 text-xs my-4 px-2 py-2 bg-red-500/10 border border-red-500/30 rounded-xl">
          <MdError size={18} />
          <span>{authErrorMessage}</span>
        </div>
      )}

      <div className="flex flex-col">
        <label
          htmlFor="email"
          className="text-sm font-semibold text-six-mut"
        >
          Correo electrónico
        </label>

        <input
          className={clsx(
            "mt-2 px-4 py-3 border rounded-2xl bg-six-paper text-six-ink placeholder:text-six-mut/70 outline-none transition focus:border-six-vio focus:ring-2 focus:ring-six-vio/40",
            {
              "border-red-500": errors.email,
              "border-six-ink/15": !errors.email,
            }
          )}
          id="email"
          type="email"
          autoComplete="email"
          placeholder="Ingresa tu correo electrónico"
          {...register("email", {
            required: {
              value: true,
              message: "El campo 'email' es requerido",
            },
            pattern: {
              value: /^\S+@\S+$/i,
              message:
                "El correo ingresado no es válido. Verifica e inténtalo nuevamente.",
            },
          })}
        />

        {errors.email && (
          <div className="flex items-center gap-1 text-red-500 text-xs mt-1">
            <MdError size={14} />
            <span>{errors.email.message}</span>
          </div>
        )}
      </div>

      <div className="flex flex-col">
        <label
          htmlFor="password"
          className="text-sm font-semibold text-six-mut"
        >
          Contraseña
        </label>

        <div className="relative mt-2">
          <input
            id="password"
            autoComplete="current-password"
            type={showPassword ? "text" : "password"}
            placeholder="••••••••"
            className={clsx(
              "w-full px-4 py-3 border rounded-2xl bg-six-paper text-six-ink placeholder:text-six-mut/70 pr-12 outline-none transition focus:border-six-vio focus:ring-2 focus:ring-six-vio/40",
              {
                "border-red-500": errors.password,
                "border-six-ink/15": !errors.password,
              }
            )}
            {...register("password", {
              required: {
                value: true,
                message: "El campo 'contraseña' es requerido.",
              },
              minLength: {
                value: 6,
                message: "La contraseña debe tener un mínimo de 6 caracteres",
              },
            })}
          />

          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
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

      <div className="flex justify-end">
        <Link
          href="/auth/forgot-password"
          className="text-sm font-semibold text-six-mut hover:text-six-ink inline-block"
        >
          ¿Olvidaste tu contraseña?
        </Link>
      </div>

      <button
        className={clsx(
          "mt-3 h-12 rounded-full text-base font-bold tracking-tight transition duration-200",
          {
            "bg-six-yel text-six-night shadow-six-btn hover:-translate-y-0.5 active:translate-y-1 active:shadow-none":
              !isPending,
            "bg-six-ink/10 text-six-mut": isPending,
          }
        )}
        disabled={isPending}
      >
        Iniciar Sesión
      </button>

      {googleAuthEnabled && (
        <>
          <div className="flex items-center">
            <div className="flex-1 border-t border-six-ink/10"></div>
            <div className="px-2 text-sm font-semibold text-six-mut">O</div>
            <div className="flex-1 border-t border-six-ink/10"></div>
          </div>

          <ButtonSocial
            callbackUrl={callbackUrl ?? "/"}
            className="flex h-12 items-center justify-center gap-2 rounded-full bg-six-surface text-sm font-bold text-six-ink ring-1 ring-six-ink/15 transition hover:ring-six-ink/40"
            provider="google"
          >
            Continuar con Google
          </ButtonSocial>
        </>
      )}

      <Link
        href="/auth/register"
        className="grid h-12 place-items-center rounded-full bg-six-ink text-sm font-bold text-six-paper transition duration-200 hover:-translate-y-0.5"
      >
        Crear una nueva cuenta
      </Link>
    </form>
  );
};
