const skeletonClass =
  "animate-pulse rounded-2xl border border-slate-200 bg-slate-100 dark:border-tournament-dark-border dark:bg-tournament-dark-surface";

export default function CompetitiveSeasonsLoading() {
  return (
    <section className="space-y-6" aria-label="Cargando temporadas competitivas" aria-busy="true">
      <div className={`${skeletonClass} h-32`} />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 6 }).map((_, index) => (
          <div key={index} className={`${skeletonClass} h-28`} />
        ))}
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className={`${skeletonClass} h-80`} />
        ))}
      </div>

      <div className={`${skeletonClass} h-80`} />
      <div className={`${skeletonClass} h-[30rem]`} />
      <div className={`${skeletonClass} h-[28rem]`} />
    </section>
  );
}
