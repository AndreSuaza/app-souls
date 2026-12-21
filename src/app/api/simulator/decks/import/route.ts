import { NextResponse } from "next/server";
import { loadPlayableSimulatorDecks } from "@/lib/simulator-deck-lab";
import { importDeckForSimulator } from "@/lib/simulator-deck-import";
import { simulatorCorsHeaders, simulatorOptionsResponse } from "@/lib/simulator-cors";
import { verifySimulatorToken } from "@/lib/simulator-token";

export const runtime = "nodejs";

const getToken = (request: Request) => request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? "";

export async function OPTIONS(request: Request) {
  return simulatorOptionsResponse(request, "POST, OPTIONS");
}

// Recibe el mazo del botón "Juégalo" y devuelve el mazo propio que debe quedar seleccionado.
export async function POST(request: Request) {
  const headers = simulatorCorsHeaders(request.headers.get("origin"));
  const session = await verifySimulatorToken(getToken(request));
  if (!session) return NextResponse.json({ error: "Token de simulador invalido." }, { status: 401, headers });

  const body = await request.json().catch(() => null);
  const deckId = body && typeof body === "object" && typeof body.deckId === "string" ? body.deckId.trim() : "";

  const result = await importDeckForSimulator(session, deckId);
  if (!result.success) {
    return NextResponse.json({ error: result.message }, { status: result.status, headers });
  }

  const decks = await loadPlayableSimulatorDecks(session);
  return NextResponse.json(
    {
      deckId: result.deckId,
      decks,
      message: result.created ? "Mazo guardado en tus mazos." : "Mazo listo para jugar.",
      success: true,
    },
    { headers },
  );
}
