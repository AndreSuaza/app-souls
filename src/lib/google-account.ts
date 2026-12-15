import type { Prisma } from "@prisma/client";

// Google acaba de probar quién es el dueño del correo. Si la cuenta nunca lo
// había verificado, pudo crearla otra persona: su contraseña se anula, y con
// ella las sesiones que ya tuviera abiertas.
export const claimUnverifiedAccount = (
  db: Pick<Prisma.TransactionClient, "user">,
  userId: string,
) =>
  db.user.updateMany({
    where: {
      id: userId,
      // En MongoDB el campo puede no existir, y null no lo encuentra.
      OR: [{ emailVerified: null }, { emailVerified: { isSet: false } }],
    },
    data: { emailVerified: new Date(), password: null },
  });
