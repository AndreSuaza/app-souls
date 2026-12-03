import { createHmac } from "node:crypto";

const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

const getSecret = () => {
  const secret =
    process.env.COSMETIC_CODE_SECRET ??
    (process.env.NODE_ENV === "production"
      ? undefined
      : process.env.SIMULATOR_TOKEN_SECRET);
  if (!secret || secret.length < 32) {
    throw new Error(
      "COSMETIC_CODE_SECRET debe configurarse con al menos 32 caracteres.",
    );
  }
  return secret;
};

export const normalizeCosmeticCode = (value: string) =>
  value.toUpperCase().replace(/[\s-]/g, "");

export const hashCosmeticCode = (value: string) =>
  createHmac("sha256", getSecret())
    .update(normalizeCosmeticCode(value))
    .digest("hex");

export const recoverableBatchPrefix = "v1-";

// Separa la emisión del hash de búsqueda. Cada ID aleatorio identifica un código del lote.
export const deriveCosmeticCode = (batchId: string, id: string) => {
  const bytes = createHmac("sha256", getSecret())
    .update(`cosmetic-code:issue:${batchId}:${id}`)
    .digest();
  const part = (offset: number) =>
    Array.from(bytes.subarray(offset, offset + 4), (byte) => CODE_ALPHABET[byte % CODE_ALPHABET.length]).join("");
  return `SIX-${part(0)}-${part(4)}-${part(8)}`;
};

export const cosmeticCodePreview = (code: string) => {
  const normalized = code.replace(/\s/g, "");
  return normalized.length > 8
    ? `${normalized.slice(0, 8)}…${normalized.slice(-4)}`
    : normalized;
};

