import { NextResponse } from "next/server";
import { isSimulatorCreatorsEnabled } from "@/lib/simulator-access";

export const simulatorCorsHeaders = (origin: string | null): Record<string, string> => {
  // Creators tiene su propio dominio, válido solo donde la función está activa.
  const allowedOrigins = [
    process.env.SIMULATOR_WEB_ORIGIN,
    isSimulatorCreatorsEnabled()
      ? process.env.SIMULATOR_CREATORS_WEB_ORIGIN
      : undefined,
  ];
  return origin && allowedOrigins.includes(origin)
    ? { "Access-Control-Allow-Origin": origin, Vary: "Origin" }
    : {};
};

export const simulatorOptionsResponse = (request: Request, methods: string) =>
  new NextResponse(null, {
    headers: {
      ...simulatorCorsHeaders(request.headers.get("origin")),
      "Access-Control-Allow-Headers": "Authorization, Content-Type, X-Simulator-Channel",
      "Access-Control-Allow-Methods": methods,
    },
  });
