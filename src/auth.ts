import NextAuth from "next-auth";
import authConfig from "@/auth.config";
import { authAdapter } from "@/lib/auth-adapter";
import { checkAccountSession, getAccountState } from "@/lib/account-session";
import { claimUnverifiedAccount } from "@/lib/google-account";
import { prisma } from "@/lib/prisma";
import { createStarterDecksForUser } from "@/lib/starter-decks";
import { normalizeEmail } from "@/utils/email";

const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7;
const SESSION_MAX_AGE_MS = SESSION_MAX_AGE_SECONDS * 1000;

export const { signIn, signOut, auth, handlers } = NextAuth({
  adapter: authAdapter,
  ...authConfig,
  session: {
    strategy: "jwt",
    maxAge: SESSION_MAX_AGE_SECONDS,
    updateAge: 60 * 60 * 24,
  },
  jwt: {
    maxAge: SESSION_MAX_AGE_SECONDS,
  },
  callbacks: {
    // jwt() se ejecuta cada vez que se crea o actualiza un token JWT.
    // Aquí es donde puedes agregar información adicional al token.
    async jwt({ token, user, trigger }) {
      const now = Date.now();
      if (user) {
        // Se lee de la base y no de `user`: al vincular Google la contraseña
        // pudo anularse después de que Auth.js cargara al usuario.
        const account = user.id
          ? await getAccountState(user.id, { fresh: true })
          : null;
        if (!account) return null;

        token.idd = account.id;
        token.credentialStamp = account.credentialStamp;
        // Fija un vencimiento absoluto para evitar sesiones infinitas.
        token.expiresAt = token.expiresAt ?? now + SESSION_MAX_AGE_MS;
      }
      // Backfill para sesiones existentes que no tengan expiresAt.
      if (!token.expiresAt) {
        token.expiresAt = now + SESSION_MAX_AGE_MS;
      }
      if (token.expiresAt && now > token.expiresAt) {
        return null;
      }

      // Cierra la sesión si la cuenta fue bloqueada o cambió de contraseña, y
      // toma siempre de la base el rol y el perfil. Lo que envía el cliente al
      // actualizar la sesión solo sirve para pedir datos recientes.
      const check = await checkAccountSession(token.idd, token.credentialStamp, {
        fresh: trigger === "update",
      });
      if (check.result === "revoked") return null;
      if (check.result === "valid") {
        const { account } = check;
        token.role = account.role;
        token.nickname = account.nickname;
        token.name = account.name;
        token.lastname = account.lastname;
        token.image = account.image || "player";
        token.profileCompleted = account.profileCompleted !== false;
        token.storeId = account.role === "store" ? account.storeId : null;
      }

      return token;
    },
    // session() se utiliza para agregar la información del token a la sesión del usuario,
    // lo que hace que esté disponible en el cliente.
    session({ session, token }) {
      if (session.user) {
        session.user.idd = token.idd;
        session.user.role = token.role;
        session.user.nickname = token.nickname;
        session.user.name = token.name;
        session.user.lastname = token.lastname;
        session.user.image = token.image;
        session.user.profileCompleted = token.profileCompleted !== false;

        // exponer storeId en sesión
        if (token.role === "store") {
          session.user.storeId = token.storeId ?? null;
        }
      }
      return session;
    },
  },
  events: {
    async linkAccount({ user, account, profile }) {
      if (
        account.provider === "google" &&
        user.id &&
        user.email &&
        profile.email &&
        normalizeEmail(user.email) === normalizeEmail(profile.email)
      ) {
        await claimUnverifiedAccount(prisma, user.id);
      }
    },
    async createUser({ user }) {
      if (!user.id) {
        throw new Error("No se pudo identificar el nuevo usuario.");
      }

      await createStarterDecksForUser(prisma, user.id);
    },
  },
  // providers: [
  //   Google,
  //   Discord,
  // ],
});
