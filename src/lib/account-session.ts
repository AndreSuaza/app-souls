import { createHmac } from "node:crypto";
import { prisma } from "@/lib/prisma";

const CACHE_TTL_MS = 10_000;
const CACHE_MAX_ENTRIES = 5_000;

const loadAccount = (userId: string) =>
  prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      role: true,
      status: true,
      nickname: true,
      name: true,
      lastname: true,
      image: true,
      storeId: true,
      profileCompleted: true,
      password: true,
    },
  });

type StoredAccount = NonNullable<Awaited<ReturnType<typeof loadAccount>>>;

export type AccountState = Omit<StoredAccount, "password"> & {
  credentialStamp: string;
};

export type AccountCheck =
  | { result: "valid"; account: AccountState }
  | { result: "revoked" }
  // La base no respondió: no se puede confirmar ni negar la sesión.
  | { result: "unavailable" };

type AccountCache = Map<
  string,
  { expiresAt: number; account: AccountState | null }
>;

// Next.js puede cargar este módulo varias veces en el mismo proceso. Se guarda
// en globalThis para que olvidar una cuenta valga en todas las rutas.
const globalForAccounts = globalThis as unknown as {
  accountStateCache?: AccountCache;
};
const cache = (globalForAccounts.accountStateCache ??= new Map());

// Se llama tras cambiar la contraseña, el rol o el estado, para que el cambio
// sea inmediato. Si se edita la base a mano, tarda como máximo CACHE_TTL_MS.
export const forgetAccountState = (userId: string) => {
  cache.delete(userId);
};

// Huella de la contraseña vigente. Va dentro de cada sesión: al cambiar la
// contraseña por cualquier vía, las sesiones anteriores dejan de coincidir.
export const getCredentialStamp = (passwordHash: string | null) => {
  const secret = process.env.NEXTAUTH_SECRET;
  if (!secret) throw new Error("NEXTAUTH_SECRET no está configurado.");
  return createHmac("sha256", secret)
    .update(`credential-stamp:${passwordHash ?? ""}`)
    .digest("base64url")
    .slice(0, 22);
};

export async function getAccountState(
  userId: string,
  { fresh = false }: { fresh?: boolean } = {},
): Promise<AccountState | null> {
  const now = Date.now();
  const cached = cache.get(userId);
  if (!fresh && cached && cached.expiresAt > now) return cached.account;

  const stored = await loadAccount(userId);
  let account: AccountState | null = null;
  if (stored) {
    const { password, ...state } = stored;
    account = { ...state, credentialStamp: getCredentialStamp(password) };
  }

  if (cache.size >= CACHE_MAX_ENTRIES) cache.clear();
  cache.set(userId, { account, expiresAt: now + CACHE_TTL_MS });
  return account;
}

const isCurrent = (account: AccountState | null, stamp: string) =>
  account?.status === "active" && account.credentialStamp === stamp;

export async function checkAccountSession(
  userId: string | undefined,
  stamp: string | undefined,
  options: { fresh?: boolean } = {},
): Promise<AccountCheck> {
  if (!userId || !stamp) return { result: "revoked" };

  try {
    let account = await getAccountState(userId, options);
    // Antes de cerrar una sesión se confirma con la base, no con la caché.
    if (!isCurrent(account, stamp) && !options.fresh) {
      account = await getAccountState(userId, { fresh: true });
    }
    return account && isCurrent(account, stamp)
      ? { result: "valid", account }
      : { result: "revoked" };
  } catch (error) {
    console.error("[account-session]", error);
    return { result: "unavailable" };
  }
}
