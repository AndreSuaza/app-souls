import { auth } from "@/auth";
import { sanitizeAuthCallbackUrl } from "@/utils/auth-callback";
import { NextResponse } from "next/server";

export const runtime = "nodejs";

// Las páginas no pueden escribir cookies y el middleware solo lee el token. Al
// envolver la ruta con auth(), la respuesta actualiza la cookie con los datos
// de la base, o la borra si la sesión fue revocada.
export const GET = auth((request) => {
  const baseUrl = process.env.NEXTAUTH_URL?.trim() || request.nextUrl.origin;
  const path = request.auth?.user?.idd
    ? sanitizeAuthCallbackUrl(request.nextUrl.searchParams.get("callbackUrl"))
    : "/auth/login";
  return NextResponse.redirect(new URL(path, baseUrl));
});
