// Un creador es un jugador con acceso adicional al simulador creators.
// Usar esta lista evita dejarlo fuera de rankings, temporadas y torneos.
export const PLAYER_ROLES: ("player" | "creator")[] = ["player", "creator"];

export const isPlayerRole = (role?: string | null) =>
  role === "player" || role === "creator";
