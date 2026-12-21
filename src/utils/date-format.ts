// Fecha larga del sitio, por ejemplo "15 de noviembre de 2026". Se fija la
// zona para que el servidor y el navegador pinten lo mismo.
const longDateFormatter = new Intl.DateTimeFormat("es-CO", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "America/Bogota",
});

export const formatLongDate = (value: Date | string) => {
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return "";

  return longDateFormatter.format(date);
};
