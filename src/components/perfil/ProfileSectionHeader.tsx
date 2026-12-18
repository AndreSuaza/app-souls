import type { ReactNode } from "react";

type Props = {
  title: string;
  description: string;
  rightSlot?: ReactNode;
};

export const ProfileSectionHeader = ({
  title,
  description,
  rightSlot,
}: Props) => {
  return (
    <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
      <div className="min-w-0">
        <h2 className="break-words text-3xl font-extrabold leading-none tracking-[-0.05em] text-six-ink sm:text-4xl">
          {title}
        </h2>
        <p className="mt-1.5 max-w-2xl text-sm text-six-mut">{description}</p>
      </div>

      {rightSlot}
    </div>
  );
};
