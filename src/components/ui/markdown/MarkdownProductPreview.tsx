"use client";

import Image from "next/image";

type Props = {
  src?: string;
  alt?: string;
};

export const MarkdownProductPreview = ({ src, alt }: Props) => {
  if (!src) return null;

  return (
    <div className="w-[220px] sm:w-[260px] md:w-[300px]">
      <div className="rounded-2xl bg-six-surface p-2 text-center shadow-six-soft transition duration-300 ease-[cubic-bezier(.3,1.4,.5,1)] hover:-translate-y-2 hover:-rotate-1 hover:shadow-six-pop">
        <div className="content-visibility-auto h-[260px] overflow-hidden rounded-xl bg-six-night/70 sm:h-[300px] md:h-[340px]">
          <Image
            src={src}
            alt={alt ?? "Producto"}
            title={alt ?? "Producto"}
            width={300}
            height={340}
            className="h-full w-full rounded-xl object-cover"
            unoptimized
          />
        </div>
        <span className="mt-2 block truncate text-xs text-six-mut">
          {alt ?? "Producto"}
        </span>
      </div>
    </div>
  );
};
