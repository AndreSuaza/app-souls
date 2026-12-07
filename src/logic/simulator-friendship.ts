export type Friendship = {
  requestedBy: string | null;
  blockedBy: string[];
};

export type FriendshipAction =
  | "request"
  | "accept"
  | "reject"
  | "cancel"
  | "remove"
  | "block"
  | "unblock"
  | "redeem";

export class FriendshipError extends Error {
  constructor(
    message: string,
    readonly status = 409,
  ) {
    super(message);
  }
}

export function relationship(
  me: string,
  peer: string,
  pair?: Friendship | null,
) {
  if (peer === me) return "self";
  if (!pair) return "none";
  if (pair.blockedBy.length) return "blocked";
  if (!pair.requestedBy) return "friend";
  return pair.requestedBy === me ? "sent" : "received";
}

export function changeFriendship(
  me: string,
  peer: string,
  pair: Friendship | null,
  action: FriendshipAction,
): Friendship | null {
  const state = relationship(me, peer, pair);
  if (state === "self")
    throw new FriendshipError("No puedes agregarte a ti mismo.");
  if (action === "block") {
    return {
      requestedBy: null,
      blockedBy: [...new Set([...(pair?.blockedBy ?? []), me])],
    };
  }
  if (action === "unblock" && pair?.blockedBy.includes(me)) {
    const blockedBy = pair.blockedBy.filter((id) => id !== me);
    return blockedBy.length ? { requestedBy: null, blockedBy } : null;
  }
  if (state === "blocked")
    throw new FriendshipError("Jugador no disponible.", 403);
  if (
    action === "redeem" ||
    (state === "received" && (action === "accept" || action === "request"))
  ) {
    return { requestedBy: null, blockedBy: [] };
  }
  if (action === "request" && state === "none")
    return { requestedBy: me, blockedBy: [] };
  if (
    (action === "cancel" && state === "sent") ||
    (action === "reject" && state === "received") ||
    (action === "remove" && state === "friend")
  )
    return null;

  throw new FriendshipError(
    "La relación ya cambió. Actualiza tu lista de amigos.",
  );
}
