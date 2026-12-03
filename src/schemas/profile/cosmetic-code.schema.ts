import { z } from "zod";

const codeInput = z
  .string()
  .trim()
  .min(8, "Ingresa un código válido.")
  .max(80, "El código es demasiado largo.");

export const RedeemCosmeticCodeSchema = z.object({
  code: codeInput,
  requestId: z.string().trim().min(8).max(120),
});

export type RedeemCosmeticCodeInput = z.infer<
  typeof RedeemCosmeticCodeSchema
>;

export const GenerateCosmeticCodesSchema = z.object({
  avatarId: z.string().min(1, "Selecciona un cosmético."),
  quantity: z.coerce.number().int().min(1).max(500),
  campaign: z.string().trim().max(120).optional().nullable(),
  expiresAt: z
    .union([z.string().trim().min(1), z.null(), z.undefined()])
    .optional(),
});

export type GenerateCosmeticCodesInput = z.infer<
  typeof GenerateCosmeticCodesSchema
>;

export const AdminCosmeticCodesQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
  status: z.enum(["ALL", "ACTIVE", "REDEEMED", "REVOKED", "EXPIRED"]).default("ALL"),
});

export type AdminCosmeticCodesQuery = z.infer<
  typeof AdminCosmeticCodesQuerySchema
>;

export const RevokeCosmeticCodeSchema = z.object({
  id: z.string().min(1),
});

export const ReadCosmeticCodesSchema = z.union([
  z.object({ id: z.string().regex(/^[\da-f]{24}$/i) }).strict(),
  z.object({ batchId: z.string().min(1).max(64) }).strict(),
]);

