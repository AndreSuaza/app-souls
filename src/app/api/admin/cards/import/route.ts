import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { importCardsFromExcelAction } from "@/actions/cards/import-cards-from-excel.action";

export const runtime = "nodejs";

const importErrorResponse = (message: string, status: number) =>
  NextResponse.json(
    {
      message,
      area: "importación de cartas",
    },
    { status },
  );

/**
 * Importación multipart fuera de Server Actions.
 *
 * Cloudflare puede rechazar una petición RSC/Server Action multipart aunque la
 * aplicación esté sana. Este endpoint conserva la misma validación, auth y
 * operación de importación, pero usa HTTP multipart estándar.
 */
export async function POST(request: Request) {
  try {
    const session = await auth();
    if (!session?.user || session.user.role !== "admin") {
      return importErrorResponse(
        "No se pudo iniciar la importación: tu sesión de administrador no es válida o expiró.",
        403,
      );
    }

    const result = await importCardsFromExcelAction(await request.formData());
    return NextResponse.json(result);
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "No se pudo procesar la importación: ocurrió un error inesperado en el servidor.";

    return importErrorResponse(
      message.includes("unexpected response")
        ? "No se pudo procesar la importación: el servidor devolvió una respuesta inesperada al validar el Excel y el ZIP."
        : message,
      message === "No autorizado" ? 403 : 500,
    );
  }
}
