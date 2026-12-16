// En MongoDB, Prisma usa estos filtros como expresiones regulares y no escapa
// el texto: "a.b@x.com" también encontraría "aXb@x.com", y un "(" haría fallar
// la consulta. Todo texto que venga del usuario debe pasar por aquí.
const escapePattern = (value: unknown) =>
  typeof value === "string"
    ? value.replace(/\0/g, "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
    : "";

export const textEquals = (value: string) => ({
  equals: escapePattern(value),
  mode: "insensitive" as const,
});

export const textContains = (value: string) => ({
  contains: escapePattern(value),
  mode: "insensitive" as const,
});

export const textStartsWith = (value: string) => ({
  startsWith: escapePattern(value),
});
