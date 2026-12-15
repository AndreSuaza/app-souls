import { createHmac, timingSafeEqual } from "node:crypto";
import { checkAccountSession, getAccountState } from "@/lib/account-session";
import { getAvatarUrl } from "@/utils/avatar-image";

export const SIMULATOR_TOKEN_TTL_SECONDS = 60 * 60 * 24;

export interface SimulatorTokenPayload {
  avatarUrl?: string;
  credentialStamp?: string;
  expiresAt: number;
  nickname: string;
  role: string;
  userId: string;
}

const encode = (value: object) => Buffer.from(JSON.stringify(value)).toString("base64url");

const secret = () => {
  const value = process.env.SIMULATOR_TOKEN_SECRET;
  if (!value || value.length < 32) throw new Error("SIMULATOR_TOKEN_SECRET must be configured with at least 32 characters.");
  return value;
};

const signature = (body: string) => createHmac("sha256", secret()).update(body).digest("base64url");

export const createSimulatorToken = async (
  payload: Omit<SimulatorTokenPayload, "credentialStamp" | "expiresAt">,
) => {
  const account = await getAccountState(payload.userId, { fresh: true });
  if (!account) throw new Error("La cuenta del simulador no existe.");
  const body = encode({ ...payload, credentialStamp: account.credentialStamp, expiresAt: Math.floor(Date.now() / 1000) + SIMULATOR_TOKEN_TTL_SECONDS });
  return `${body}.${signature(body)}`;
};

const readSimulatorToken = (token: string): SimulatorTokenPayload | null => {
  const [body, receivedSignature] = token.split(".");
  if (!body || !receivedSignature) return null;

  const expectedSignature = signature(body);
  if (receivedSignature.length !== expectedSignature.length || !timingSafeEqual(Buffer.from(receivedSignature), Buffer.from(expectedSignature))) {
    return null;
  }

  try {
    const payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as SimulatorTokenPayload;
    return payload.expiresAt > Math.floor(Date.now() / 1000) && payload.userId && payload.nickname ? payload : null;
  } catch {
    return null;
  }
};

// Además de la firma, comprueba que la cuenta siga activa y con la misma
// contraseña, y devuelve el rol y el perfil actuales.
export const verifySimulatorToken = async (
  token: string,
): Promise<SimulatorTokenPayload | null> => {
  const payload = readSimulatorToken(token);
  if (!payload) return null;

  const check = await checkAccountSession(payload.userId, payload.credentialStamp);
  if (check.result === "revoked") return null;
  if (check.result === "unavailable") return payload;
  return {
    ...payload,
    avatarUrl: getAvatarUrl(check.account.image),
    nickname: check.account.nickname,
    role: check.account.role,
  };
};
