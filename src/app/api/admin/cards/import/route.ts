import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { importCardsFromExcelAction } from "@/actions/cards/import-cards-from-excel.action";

export const runtime = "nodejs";

/**
 * Importación multipart fuera de Server Actions.
 *
 * Cloudflare puede rechazar una petición RSC/Server Action multipart aunque la
 * aplicación esté sana. Este endpoint conserva la misma validación, auth y
 * operación de importación, pero usa HTTP multipart estándar.
 */
export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user || session.user.role !== "admin") {
    return NextResponse.json({ message: "No autorizado." }, { status: 403 });
  }

  try {
    const result = await importCardsFromExcelAction(await request.formData());
    return NextResponse.json(result);
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "No se pudo procesar el archivo Excel.";

    return NextResponse.json(
      { message },
      { status: message === "No autorizado" ? 403 : 500 },
    );
  }
}
