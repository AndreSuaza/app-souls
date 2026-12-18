import Link from "next/link";

interface Props {
  title: string;
  description?: string;
  linkLabel?: string;
  linkHref?: string;
}

// Encabezado de sección: título grande a la izquierda y enlace opcional a la derecha.
export const SixSectionHeading = ({
  title,
  description,
  linkLabel,
  linkHref,
}: Props) => (
  <div className="mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-2 md:mb-8">
    <div>
      <h2 className="text-4xl font-extrabold leading-none tracking-[-0.05em] md:text-5xl">
        {title}
      </h2>
      {description ? (
        <p className="mt-2 max-w-xl text-base text-six-mut">{description}</p>
      ) : null}
    </div>
    {linkLabel && linkHref ? (
      <Link
        href={linkHref}
        title={linkLabel}
        className="font-label text-xs underline decoration-six-pink decoration-2 underline-offset-4 transition-colors hover:text-six-mag"
      >
        {linkLabel}
      </Link>
    ) : null}
  </div>
);
