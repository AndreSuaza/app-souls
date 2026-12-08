export function profileNameError(input: string): string {
  const value = input.trim().normalize("NFC");
  if (value.length < 2 || value.length > 50)
    return "Escribe entre 2 y 50 caracteres.";
  if (!/^\p{L}[\p{L}\p{M}]*(?:[ '’-]\p{L}[\p{L}\p{M}]*)*$/u.test(value))
    return "Usa letras y separa las palabras con un solo espacio, guion o apóstrofe.";
  return "";
}
