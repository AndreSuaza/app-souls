import Link from "next/link";
import clsx from "clsx";
import type { MouseEventHandler, ReactNode } from "react";

type SixButtonVariant = "primary" | "dark" | "soft" | "whatsapp";
type SixButtonSize = "sm" | "md";

interface Props {
  children: ReactNode;
  title: string;
  variant?: SixButtonVariant;
  size?: SixButtonSize;
  // Icono dentro del círculo de la izquierda.
  icon?: ReactNode;
  // Con href se pinta como enlace; sin href, como botón.
  href?: string;
  external?: boolean;
  type?: "button" | "submit";
  disabled?: boolean;
  onClick?: MouseEventHandler<HTMLElement>;
  className?: string;
}

const variantClassName: Record<SixButtonVariant, string> = {
  primary:
    "bg-six-yel text-six-night shadow-six-btn hover:-translate-y-0.5 active:translate-y-1 active:shadow-none",
  dark: "bg-six-night text-white ring-1 ring-white/15 hover:-translate-y-0.5 hover:bg-black",
  soft: "bg-six-surface text-six-ink ring-1 ring-six-ink/15 hover:-translate-y-0.5 hover:ring-six-ink/40",
  // Verde propio de WhatsApp: las redes conservan su identidad.
  whatsapp:
    "bg-[#25d366] text-[#06301a] shadow-[0_4px_0_#128c4a] hover:-translate-y-0.5 active:translate-y-1 active:shadow-none",
};

const iconClassName: Record<SixButtonVariant, string> = {
  primary: "bg-six-night text-six-yel",
  dark: "bg-white/15 text-white",
  soft: "bg-six-ink/10 text-six-ink",
  whatsapp: "bg-[#06301a] text-[#25d366]",
};

export const SixButton = ({
  children,
  title,
  variant = "primary",
  size = "md",
  icon,
  href,
  external = false,
  type = "button",
  disabled = false,
  onClick,
  className,
}: Props) => {
  const classes = clsx(
    "inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-full font-display font-bold tracking-tight",
    "transition duration-200 ease-[cubic-bezier(.3,1.4,.5,1)]",
    "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-six-vio",
    "disabled:pointer-events-none disabled:opacity-50",
    size === "md" ? "h-12 text-base" : "h-10 text-sm",
    icon
      ? size === "md"
        ? "pl-2 pr-5"
        : "pl-1.5 pr-4"
      : size === "md"
        ? "px-6"
        : "px-4",
    variantClassName[variant],
    className,
  );

  const content = (
    <>
      {icon ? (
        <span
          aria-hidden="true"
          className={clsx(
            "grid place-items-center rounded-full",
            size === "md" ? "h-8 w-8 text-lg" : "h-7 w-7 text-base",
            iconClassName[variant],
          )}
        >
          {icon}
        </span>
      ) : null}
      {children}
    </>
  );

  if (href) {
    return (
      <Link
        href={href}
        title={title}
        target={external ? "_blank" : undefined}
        rel={external ? "noopener noreferrer" : undefined}
        onClick={onClick}
        className={classes}
      >
        {content}
      </Link>
    );
  }

  return (
    <button
      type={type}
      title={title}
      disabled={disabled}
      onClick={onClick}
      className={classes}
    >
      {content}
    </button>
  );
};
