const bogotaDay = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/Bogota", year: "numeric", month: "2-digit", day: "2-digit",
});

type FinishedTournament = {
  storeId: string;
  date: Date;
  tournamentPlayers: { userId: string }[];
};

export function countBattlePassTournaments(tournaments: FinishedTournament[]) {
  const totals = new Map<string, number>();
  const counted = new Set<string>();

  for (const tournament of tournaments) {
    const slot = tournament.storeId + "/" + bogotaDay.format(tournament.date);
    for (const { userId } of tournament.tournamentPlayers) {
      const key = userId + "/" + slot;
      if (counted.has(key)) continue;
      counted.add(key);
      totals.set(userId, (totals.get(userId) ?? 0) + 1);
    }
  }
  return totals;
}

export const calculateBattlePassProgress = ({
  automaticProgress,
  manualOffset,
  maxLevel,
}: {
  automaticProgress: number;
  manualOffset: number;
  maxLevel: number;
}) => {
  const rawProgress = automaticProgress + manualOffset;

  return Math.max(0, Math.min(rawProgress, Math.max(0, maxLevel)));
};

export const isPhysicalRewardPending = ({
  rewardType,
  levelNumber,
  progress,
  claimStatus,
}: {
  rewardType: string;
  levelNumber: number;
  progress: number;
  claimStatus?: string | null;
}) =>
  rewardType === "MANUAL" &&
  levelNumber <= progress &&
  claimStatus !== "FULFILLED";
