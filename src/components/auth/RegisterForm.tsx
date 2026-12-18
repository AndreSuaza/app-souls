"use client";

import clsx from "clsx";
import { SubmitHandler, useForm } from "react-hook-form";
import { useEffect, useState, useTransition } from "react";
import { resendEmailVerification, userRegistration } from "@/actions";
import { AiOutlineEye, AiOutlineEyeInvisible } from "react-icons/ai";
import { MdError, MdCheckCircle } from "react-icons/md";
import Link from "next/link";
import { palabrasProhibidas } from "@/models/inappropriateWords.model";
import { ButtonSocial } from "@/components/login/ButtonSocial";

type FormInputs = {
  name: string;
  lastname: string;
  nickname: string;
  image: string;
  email: string;
  password: string;
  confirmPassword: string;
};

export const RegisterForm = () => {
  const googleAuthEnabled = process.env.NEXT_PUBLIC_ENABLE_GOOGLE_AUTH !== "false";
  const {
    register,
    handleSubmit,
    getValues,
    formState: { errors },
  } = useForm<FormInputs>();
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [cooldownSeconds, setCooldownSeconds] = useState(0);
  const [isPending, startTransition] = useTransition();
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    if (!success || cooldownSeconds <= 0) return;

    const timer = window.setInterval(() => {
      setCooldownSeconds((current) => Math.max(0, current - 1));
    }, 1000);

    return () => window.clearInterval(timer);
  }, [cooldownSeconds, success]);

  const onSubmit: SubmitHandler<FormInputs> = async (data) => {
    setError(null);
    setSuccess(false);

    startTransition(async () => {
      const resp = await userRegistration(data);

      if (resp.success) {
        setSuccess(true);
        setCooldownSeconds(resp.retryAfterSeconds ?? 60);
        return;
      }

      setError(
        resp.message ?? "No se pudo completar el registro. Intenta nuevamente.",
      );
    });
  };

  const onResendVerification = () => {
    if (cooldownSeconds > 0) return;

    setError(null);

    startTransition(async () => {
      const resp = await resendEmailVerification(getValues("email"));

      if (resp.success) {
        setSuccess(true);
        setCooldownSeconds(resp.retryAfterSeconds ?? 60);
        return;
      }

      setError(
        resp.message ??
          "No se pudo reenviar el correo de verificacion. Intenta nuevamente.",
      );
      if (resp.retryAfterSeconds) {
        setCooldownSeconds(resp.retryAfterSeconds);
      }
    });
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
      {error && (
        <div className="flex items-center gap-2 text-red-500 text-sm my-2 px-2 py-2 bg-red-500/10 border border-red-500/30 rounded-xl">
          <MdError size={18} />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="flex items-center gap-2 text-green-600 text-sm my-2 px-2 py-2 bg-emerald-500/10 border border-emerald-500/30 rounded-xl">
          <MdCheckCircle size={18} />
          <span>
            Por favor verifica tu correo electronico para completar tu registro.
          </span>
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-2 lg:gap-5">
        <div className="flex flex-col">
          <label
            htmlFor="name"
            className="text-xs font-semibold text-six-mut"
          >
            Nombre
          </label>
          <input
            className={clsx(
              "mt-2 px-4 py-3 border rounded-2xl bg-six-paper text-six-ink placeholder:text-six-mut/70 outline-none transition focus:border-six-vio focus:ring-2 focus:ring-six-vio/40",
              {
                "border-red-500": errors.name,
                "border-six-ink/15": !errors.name,
              },
            )}
            type="name"
            placeholder="Ingresa tu nombre"
            {...register("name", {
              required: "El campo 'nombre' es requerido.",
              minLength: {
                value: 3,
                message: "Debe tener al menos 3 caracteres.",
              },
              maxLength: {
                value: 15,
                message: "Debe tener máximo 15 caracteres.",
              },
              validate: {
                noRepetidos: (value) =>
                  !/([a-zA-Z0-9._])\1{3,}/.test(value) ||
                  "No permite repetir el mismo caracter muchas veces.",
                noSoloNumeros: (value) =>
                  !/^\d+$/.test(value) || "No puede ser solo números.",
                noUrls: (value) =>
                  !/@|www\./.test(value) || "No permite correos o URLs.",
                noProhibidas: (value) => {
                  const lower = value.toLowerCase();
                  return (
                    !palabrasProhibidas.some((p) => lower.includes(p)) ||
                    "Contiene palabras restringidas."
                  );
                },
              },
            })}
          />

          {errors.name && (
            <div className="flex items-center gap-1 text-red-500 text-xs mt-1">
              <MdError size={14} />
              <span>{errors.name.message}</span>
            </div>
          )}
        </div>

        <div className="flex flex-col">
          <label
            htmlFor="text"
            className="text-xs font-semibold text-six-mut"
          >
            Apellido
          </label>
          <input
            className={clsx(
              "mt-2 px-4 py-3 border rounded-2xl bg-six-paper text-six-ink placeholder:text-six-mut/70 outline-none transition focus:border-six-vio focus:ring-2 focus:ring-six-vio/40",
              {
                "border-red-500": errors.name,
                "border-six-ink/15": !errors.name,
              },
            )}
            type="text"
            placeholder="Ingresa tu apellido"
            {...register("lastname", {
              required: "El campo 'apellido' es requerido.",
              minLength: {
                value: 3,
                message: "Debe tener al menos 3 caracteres.",
              },
              maxLength: {
                value: 10,
                message: "Debe tener máximo 10 caracteres.",
              },
              validate: {
                noRepetidos: (value) =>
                  !/([a-zA-Z0-9._])\1{3,}/.test(value) ||
                  "No permite repetir el mismo caracter muchas veces",
                noSoloNumeros: (value) =>
                  !/^\d+$/.test(value) || "No puede ser solo números.",
                noUrls: (value) =>
                  !/@|www\./.test(value) || "No permite correos o URLs.",
                noProhibidas: (value) => {
                  const lower = value.toLowerCase();
                  return (
                    !palabrasProhibidas.some((p) => lower.includes(p)) ||
                    "Contiene palabras restringidas."
                  );
                },
              },
            })}
          />

          {errors.lastname && (
            <div className="flex items-center gap-1 text-red-500 text-xs mt-1">
              <MdError size={14} />
              <span>{errors.lastname.message}</span>
            </div>
          )}
        </div>

        <div className="flex flex-col">
          <label
            htmlFor="text"
            className="text-xs font-semibold text-six-mut"
          >
            Nickname
          </label>
          <input
            className={clsx(
              "mt-2 px-4 py-3 border rounded-2xl bg-six-paper text-six-ink placeholder:text-six-mut/70 outline-none transition focus:border-six-vio focus:ring-2 focus:ring-six-vio/40",
              {
                "border-red-500": errors.nickname,
                "border-six-ink/15": !errors.nickname,
              },
            )}
            type="text"
            placeholder="Crea tu nickname"
            maxLength={10}
            {...register("nickname", {
              required: "El campo 'nickname' es requerido.",
              minLength: {
                value: 3,
                message: "Debe tener al menos 3 caracteres.",
              },
              maxLength: {
                value: 10,
                message: "Debe tener máximo 10 caracteres.",
              },
              pattern: {
                value: /^[a-zA-Z0-9._]+$/,
                message:
                  "Solo permite letras, numeros, puntos y guiones bajos.",
              },
              validate: {
                noRepetidos: (value) =>
                  !/([a-zA-Z0-9._])\1{3,}/.test(value) ||
                  "No permite repetir el mismo caracter muchas veces",
                noSoloNumeros: (value) =>
                  !/^\d+$/.test(value) || "No puede ser solo números.",
                noUrls: (value) =>
                  !/@|www\./.test(value) || "No permite correos o URLs.",
                noProhibidas: (value) => {
                  const lower = value.toLowerCase();
                  return (
                    !palabrasProhibidas.some((p) => lower.includes(p)) ||
                    "Contiene palabras restringidas."
                  );
                },
              },
            })}
          />

          {errors.nickname && (
            <div className="flex items-center gap-1 text-red-500 text-xs mt-1">
              <MdError size={14} />
              <span>{errors.nickname.message}</span>
            </div>
          )}
        </div>

        <div className="flex flex-col">
          <label
            htmlFor="email"
            className="text-xs font-semibold text-six-mut"
          >
            Email
          </label>
          <input
            className={clsx(
              "mt-2 px-4 py-3 border rounded-2xl bg-six-paper text-six-ink placeholder:text-six-mut/70 outline-none transition focus:border-six-vio focus:ring-2 focus:ring-six-vio/40",
              {
                "border-red-500": errors.email,
                "border-six-ink/15": !errors.email,
              },
            )}
            type="email"
            placeholder="Ingresa tu correo electrónico"
            {...register("email", {
              required: {
                value: true,
                message: "El campo 'email' es requerido.",
              },
              pattern: {
                value: /^\S+@\S+$/i,
                message:
                  "Ingresado no es valido. Verifica e intentalo nuevamente.",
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
            className="text-xs font-semibold text-six-mut"
          >
            Contraseña
          </label>
          <div className="relative mt-2">
            <input
              type={showPassword ? "text" : "password"}
              placeholder="••••••••"
              className={clsx(
                "w-full px-4 py-3 border rounded-2xl bg-six-paper text-six-ink placeholder:text-six-mut/70 pr-12 outline-none transition focus:border-six-vio focus:ring-2 focus:ring-six-vio/40",
                {
                  "border-red-500": errors.password,
                  "border-six-ink/15": !errors.password,
                },
              )}
              {...register("password", {
                required: "El campo 'contraseña' es requerido.",
                minLength: {
                  value: 8,
                  message: "Debe tener al menos 8 caracteres",
                },
                validate: {
                  hasUppercase: (v) =>
                    /[A-Z]/.test(v) || "Debe contener una mayúscula",
                  hasNumber: (v) => /\d/.test(v) || "Debe contener un número",
                  hasSpecialChar: (v) =>
                    /[!@#$%^&*(),.?\":{}|<>]/.test(v) ||
                    "Debe contener un caracter especial",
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
            htmlFor="confirmPassword"
            className="text-xs font-semibold text-six-mut"
          >
            Confirmar contraseña
          </label>
          <div className="relative mt-2">
            <input
              type={showPassword ? "text" : "password"}
              placeholder="••••••••"
              className={clsx(
                "w-full px-4 py-3 border rounded-2xl bg-six-paper text-six-ink placeholder:text-six-mut/70 pr-12 outline-none transition focus:border-six-vio focus:ring-2 focus:ring-six-vio/40",
                {
                  "border-red-500": errors.confirmPassword,
                  "border-six-ink/15": !errors.confirmPassword,
                },
              )}
              {...register("confirmPassword", {
                required: "El campo 'confirmar contraseña' es requerido.",
                minLength: {
                  value: 8,
                  message: "Debe tener al menos 8 caracteres",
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

          {errors.confirmPassword && (
            <div className="flex items-center gap-1 text-red-500 text-xs mt-1">
              <MdError size={14} />
              <span>{errors.confirmPassword.message}</span>
            </div>
          )}
        </div>
      </div>

      <button
        className={clsx(
          "mt-3 h-12 rounded-full text-base font-bold tracking-tight transition duration-200 inline-flex items-center justify-center gap-2",
          {
            "bg-six-yel text-six-night shadow-six-btn hover:-translate-y-0.5 active:translate-y-1 active:shadow-none":
              !success && !isPending,
            "bg-six-ink/10 text-six-mut": success || isPending,
          },
        )}
        disabled={success || isPending}
        aria-busy={isPending}
      >
        {isPending && (
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-six-night border-t-transparent" />
        )}
        {isPending ? "Registrando..." : "Registrarse"}
      </button>

      {googleAuthEnabled && (
        <>
          <div className="flex items-center">
            <div className="flex-1 border-t border-six-ink/10"></div>
            <div className="px-2 text-sm font-semibold text-six-mut">O</div>
            <div className="flex-1 border-t border-six-ink/10"></div>
          </div>

          <ButtonSocial
            className="flex h-12 items-center justify-center gap-2 rounded-full bg-six-surface text-sm font-bold text-six-ink ring-1 ring-six-ink/15 transition hover:ring-six-ink/40"
            provider="google"
          >
            Continuar con Google
          </ButtonSocial>
        </>
      )}

      {success && (
        <button
          type="button"
          onClick={onResendVerification}
          disabled={isPending || cooldownSeconds > 0}
          className={clsx(
            "py-2 text-sm font-semibold transition",
            cooldownSeconds > 0 || isPending
              ? "text-six-mut cursor-not-allowed"
              : "text-six-mag hover:text-six-mag",
          )}
        >
          {cooldownSeconds > 0
            ? `Reenviar correo en ${cooldownSeconds}s`
            : "Reenviar correo de verificacion"}
        </button>
      )}

      <Link
        className="mt-0.5 text-center text-sm font-semibold text-six-mut"
        href={"/auth/login"}
      >
        {" "}
        ¿Ya tienes una cuenta?{" "}
      </Link>
    </form>
  );
};
