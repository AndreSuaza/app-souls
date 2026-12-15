import type { NextAuthConfig } from "next-auth";

import Credentials from "next-auth/providers/credentials";
import Google from "next-auth/providers/google";
import { verifyCredentials } from "@/lib/credentials";

export const runtime = "nodejs";

const googleProvider = Google({
  allowDangerousEmailAccountLinking: true,
  authorization: {
    params: {
      prompt: "select_account",
      scope: "openid email profile",
    },
  },
});

// Notice this is only an object, not a full Auth.js instance
export default {
  providers: [
    ...(process.env.ENABLE_GOOGLE_AUTH === "false" ? [] : [googleProvider]),
    // GitHub,
    Credentials({
      authorize: async (credentials, request) => {
        const result = await verifyCredentials(
          { email: credentials.email, password: credentials.password },
          request.headers,
        );
        if (!result.ok) throw new Error(result.message);
        return result.user;
      },
    }),
  ],
  callbacks: {
    async signIn({ account, profile, user }) {
      if (account?.provider !== "google") return true;

      if (profile?.email_verified !== true) {
        return "/auth/login?error=GoogleEmailNotVerified";
      }

      if (user.status === "inactive" || user.status === "banned") {
        return "/auth/login?error=AccountInactive";
      }

      return true;
    },
  },
  secret: process.env.NEXTAUTH_SECRET,
} satisfies NextAuthConfig;
