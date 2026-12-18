// Un error de validación de Zod llega como la lista de fallos en JSON.
// Aquí se convierte en un texto que la persona pueda leer.

const DEFAULT_ZOD_MESSAGE =
  /^(Required|Invalid|Expected|String must|Number must|Array must|Unrecognized)/;

export const VALIDATION_FALLBACK_MESSAGE =
  "Revisa los datos e inténtalo de nuevo.";

// Devuelve null si el mensaje no es una lista de fallos de validación.
export const readValidationMessage = (message: string): string | null => {
  const trimmed = message.trim();
  if (!trimmed.startsWith("[")) return null;

  try {
    const issues: unknown = JSON.parse(trimmed);
    if (!Array.isArray(issues)) return null;

    const first = issues.find(
      (issue): issue is { message: string } =>
        typeof issue === "object" &&
        issue !== null &&
        typeof (issue as { message?: unknown }).message === "string",
    );
    const text = first?.message.trim() ?? "";

    // Los mensajes por defecto de Zod salen en inglés: se usa el genérico.
    return !text || DEFAULT_ZOD_MESSAGE.test(text)
      ? VALIDATION_FALLBACK_MESSAGE
      : text;
  } catch {
    return null;
  }
};

// Texto para mostrar a partir de un error capturado.
export const getErrorMessage = (error: unknown, fallback: string) => {
  if (!(error instanceof Error) || !error.message.trim()) return fallback;
  return readValidationMessage(error.message) ?? error.message;
};
