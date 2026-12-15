import { z } from "zod";
import { passwordSchema } from "./change-password.schema";

// El token debe ser texto: un objeto llegaría a Prisma como filtro y
// coincidiría con el token de otro usuario.
export const ResetPasswordSchema = z.object({
  token: z.string().trim().min(1).max(100),
  newPassword: passwordSchema,
});
