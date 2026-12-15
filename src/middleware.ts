import NextAuth, { type NextAuthConfig } from "next-auth";
import { NextResponse } from "next/server";

const adminRoutes = ["/admin"];
// rutas a las que el usuario con role store puede acceder
const storeAllowedAdminRoutes = [
  "/admin/torneos",
];
// rutas a las que el usuario con role news puede acceder
const newsAllowedAdminRoutes = ["/admin/noticias"];
const protectedRoutes = ["/perfil"];
const battlePassRoute = "/perfil/pase-batalla";
const authRoutes = [
  "/auth/login",
  "/auth/register",
  "/auth/forgot-password",
  "/auth/reset-password",
];
const apiAuthPrefix = "/api/auth";
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7;
const maintenancePath = "/mantenimiento";
const canonicalHost = "soulsinxtinction.com";
const alternateCanonicalHost = "www.soulsinxtinction.com";
const maintenanceEnabled =
  process.env.MAINTENANCE_MODE === "true" ||
  process.env.MAINTENANCE_MODE === "1";
const crawlerSensitiveRoutes = ["/boveda", "/laboratorio", "/perfil"];
const blockedCrawlerUserAgents = [
  "ahrefsbot",
  "amazonbot",
  "bytespider",
  "claudebot",
  "curl",
  "dataforseobot",
  "dotbot",
  "go-http-client",
  "httpclient",
  "libwww-perl",
  "mj12bot",
  "petalbot",
  "python-requests",
  "scrapy",
  "semrushbot",
  "serpstatbot",
  "wget",
  "zgrab",
];
const linkPreviewUserAgents = [
  "discordbot",
  "facebookexternalhit",
  "facebot",
  "linkedinbot",
  "slackbot",
  "telegrambot",
  "twitterbot",
  "whatsapp",
];

// Config especial para middleware: NADA de MongoDB, Prisma, bcrypt, etc.
// Esto debido a que EDGE no soporta esas librerías (solo Node.js).
// Por eso solo validamos el JWT y no hacemos nada más avanzado.
const middlewareAuthConfig: NextAuthConfig = {
  secret: process.env.NEXTAUTH_SECRET,
  session: { strategy: "jwt", maxAge: SESSION_MAX_AGE_SECONDS },
  providers: [], // no hacen falta para validar el JWT
  callbacks: {
    jwt({ token }) {
      // Respeta el vencimiento absoluto definido en el servidor.
      if (token.expiresAt && Date.now() > token.expiresAt) {
        return null;
      }
      // Sesiones creadas antes de poder revocarlas: deben iniciar de nuevo.
      if (!token.credentialStamp) return null;
      return token;
    },
    session({ session, token }) {
      if (session.user) {
        session.user.role = token.role;
        session.user.profileCompleted = token.profileCompleted !== false;
      }
      return session;
    },
  },
};

const { auth: baseAuth } = NextAuth(middlewareAuthConfig);

export default baseAuth((req) => {
  const { nextUrl } = req;
  const forwardedHost = req.headers.get("x-forwarded-host")?.split(",")[0].trim();
  const requestHost = (forwardedHost || req.headers.get("host") || nextUrl.hostname)
    .split(":")[0]
    .toLowerCase();
  const path = nextUrl.pathname;
  const isLoggedIn = !!req.auth;
  const profileCompleted = req.auth?.user.profileCompleted !== false;
  const userAgent = req.headers.get("user-agent")?.toLowerCase() ?? "";
  const isBattlePassLinkPreview =
    path === battlePassRoute &&
    linkPreviewUserAgents.some((bot) => userAgent.includes(bot));

  if (requestHost === alternateCanonicalHost) {
    const canonicalUrl = nextUrl.clone();
    canonicalUrl.protocol = "https:";
    canonicalUrl.hostname = canonicalHost;
    canonicalUrl.port = "";
    return NextResponse.redirect(canonicalUrl, 308);
  }

  if (
    crawlerSensitiveRoutes.some((route) => path.startsWith(route)) &&
    (userAgent.length === 0 ||
      blockedCrawlerUserAgents.some((bot) => userAgent.includes(bot)))
  ) {
    return new NextResponse("Forbidden", { status: 403 });
  }

  // Permitir todas las rutas de API de autenticación
  if (path.startsWith(apiAuthPrefix)) {
    return NextResponse.next();
  }

  if (maintenanceEnabled) {
    const isMaintenanceRoute = path.startsWith(maintenancePath);
    const isAuthRoute = path.startsWith("/auth");
    const isApiRoute = path.startsWith("/api");
    const role = req.auth?.user.role;

    // Redirigimos a mantenimiento salvo que sea admin o este en rutas permitidas.
    if (!isMaintenanceRoute && !isAuthRoute && !isApiRoute && role !== "admin") {
      return NextResponse.redirect(new URL(maintenancePath, nextUrl));
    }
  }

  // Redirigir a /dashboard si el usuario está logueado y trata de acceder a rutas de autenticación
  if (isLoggedIn && authRoutes.includes(path)) {
    return NextResponse.redirect(
      new URL(profileCompleted ? "/" : "/auth/complete-profile", nextUrl),
    );
  }

  if (
    isLoggedIn &&
    !profileCompleted &&
    !path.startsWith("/auth/complete-profile") &&
    !path.startsWith("/auth/google/") &&
    !path.startsWith("/auth/session/") &&
    !path.startsWith("/api/simulator/auth/google")
  ) {
    const callbackUrl = `${path}${nextUrl.search}`;
    const completionUrl = new URL("/auth/complete-profile", nextUrl);
    completionUrl.searchParams.set("callbackUrl", callbackUrl);
    return NextResponse.redirect(completionUrl);
  }

  // Redirigir a /login si el usuario no está logueado y trata de acceder a una ruta protegida
  if (adminRoutes.some((route) => path.startsWith(route))) {
    if (!isLoggedIn) {
      return NextResponse.redirect(new URL("/auth/login", nextUrl));
    }

    const role = req.auth?.user.role;

    if (role !== "admin" && role !== "store" && role !== "news") {
      return NextResponse.redirect(new URL("/", nextUrl));
    }

    if (
      path.startsWith("/admin/pase-batalla/entregas-tienda") &&
      role !== "admin"
    ) {
      return NextResponse.redirect(new URL("/", nextUrl));
    }

    // Restricción específica para usuarios con role store
    if (role === "store") {
      const isAllowed = storeAllowedAdminRoutes.some((allowedRoute) =>
        path.startsWith(allowedRoute)
      );

      // Si intenta acceder a cualquier otra ruta admin → bloquear
      if (!isAllowed) {
        return NextResponse.redirect(new URL("/", nextUrl));
      }
    }

    if (role === "news") {
      const isAllowed = newsAllowedAdminRoutes.some((allowedRoute) =>
        path.startsWith(allowedRoute)
      );

      if (!isAllowed) {
        return NextResponse.redirect(new URL("/", nextUrl));
      }
    }
  }

  // Proteger rutas generales (como /perfil)
  if (
    protectedRoutes.some(
      (route) => path === route || path.startsWith(`${route}/`),
    )
  ) {
    if (!isLoggedIn) {
      if (isBattlePassLinkPreview) {
        return NextResponse.next();
      }

      return NextResponse.redirect(new URL("/auth/login", nextUrl));
    }
  }

  return NextResponse.next();
});

export const config = {
  matcher: [
    /*
     * Run middleware for all application routes so MAINTENANCE_MODE can block
     * public pages, while excluding Next internals and static files.
     */
    "/((?!_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml|.*\\..*).*)",
  ],
};
