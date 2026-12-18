import Image from "next/image";
import Link from "next/link";
import clsx from "clsx";
import { IoTrophyOutline } from "react-icons/io5";
import type {
  HomePlayer,
  HomeTournament,
} from "@/actions/home/get-home-highlights.action";
import { SixButton } from "@/components/ui/six/SixButton";
import { SixSectionHeading } from "@/components/ui/six/SixSectionHeading";
import { SixTag } from "@/components/ui/six/SixTag";
import { getAvatarUrl } from "@/utils/avatar-image";

interface Props {
  tournaments: HomeTournament[];
  topPlayers: HomePlayer[];
}

const statusLabels: Record<HomeTournament["status"], string> = {
  pending: "Programado",
  in_progress: "En curso",
  finished: "Finalizado",
};

// Las fechas se pintan en el servidor: se fija la zona para que no dependan de la del VPS.
const dayFormatter = new Intl.DateTimeFormat("es-CO", {
  day: "2-digit",
  timeZone: "America/Bogota",
});
const monthFormatter = new Intl.DateTimeFormat("es-CO", {
  month: "short",
  timeZone: "America/Bogota",
});

export const HomeCompetitive = ({ tournaments, topPlayers }: Props) => {
  if (tournaments.length === 0 && topPlayers.length === 0) return null;

  return (
    <section>
      <SixSectionHeading
        title="Torneos"
        linkLabel="Ver el calendario"
        linkHref="/eventos"
      />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] lg:gap-6">
        <ul className="flex flex-col gap-2.5">
          {tournaments.map((tournament) => {
            const date = new Date(tournament.date);

            return (
              <li key={tournament.id}>
                <Link
                  href={`/torneos/${tournament.id}`}
                  title={`Ver torneo ${tournament.title}`}
                  className="flex items-center gap-3.5 rounded-2xl bg-six-surface p-2.5 pr-4 shadow-six-soft transition duration-200 hover:translate-x-1.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-six-vio"
                >
                  <span className="grid h-14 w-14 shrink-0 place-items-center rounded-xl bg-six-pink text-white">
                    <span className="text-center">
                      <span className="block text-xl font-extrabold leading-none tracking-tight">
                        {dayFormatter.format(date)}
                      </span>
                      <span className="block font-label text-[10px] leading-tight">
                        {monthFormatter.format(date).replace(".", "")}
                      </span>
                    </span>
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-lg font-bold tracking-tight">
                      {tournament.title}
                    </span>
                    {tournament.storeName ? (
                      <span className="block truncate font-label text-[11px] text-six-mut">
                        {tournament.storeName}
                      </span>
                    ) : null}
                  </span>
                  <span
                    className={clsx(
                      "shrink-0 rounded-full px-2.5 py-1 font-label text-[11px]",
                      tournament.status === "in_progress"
                        ? "bg-six-grn text-six-night"
                        : tournament.status === "pending"
                          ? "bg-six-yel text-six-night"
                          : "ring-1 ring-six-ink/20",
                    )}
                  >
                    {statusLabels[tournament.status]}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>

        {topPlayers.length > 0 && (
          <div className="rounded-3xl bg-six-pulse p-5 text-white md:p-6">
            <SixTag tone="pink">Top jugadores</SixTag>
            <ol className="mt-4 flex flex-col">
              {topPlayers.map((player, index) => (
                <li
                  key={player.id}
                  className="border-b border-white/20 last:border-b-0"
                >
                  <Link
                    href={`/perfil/${encodeURIComponent(player.nickname)}`}
                    title={`Ver perfil de ${player.nickname}`}
                    className="flex items-center gap-3 py-2.5 transition-transform duration-200 hover:translate-x-1.5"
                  >
                    <span
                      className={clsx(
                        "grid h-7 w-7 shrink-0 place-items-center rounded-full font-label text-xs font-bold",
                        index === 0
                          ? "bg-six-yel text-six-night"
                          : "bg-six-night/40",
                      )}
                    >
                      {index + 1}
                    </span>
                    <Image
                      src={getAvatarUrl(player.image)}
                      alt={`Avatar de ${player.nickname}`}
                      title={player.nickname}
                      width={64}
                      height={64}
                      className="h-8 w-8 shrink-0 rounded-full object-cover"
                    />
                    <span className="min-w-0 flex-1 truncate text-lg font-bold tracking-tight">
                      {player.nickname}
                    </span>
                    <span className="shrink-0 font-label text-xs">
                      {player.eloPoints} ELO
                    </span>
                  </Link>
                </li>
              ))}
            </ol>
            <SixButton
              href="/jugadores"
              title="Ver el ranking de jugadores"
              variant="dark"
              size="sm"
              icon={<IoTrophyOutline />}
              className="mt-5"
            >
              Ver el ranking
            </SixButton>
          </div>
        )}
      </div>
    </section>
  );
};
