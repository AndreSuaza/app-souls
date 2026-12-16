// Next entrega una lista cuando un parámetro se repite en la URL
// (?text=a&text=b). Las páginas esperan un solo valor: se usa el primero.
export const firstSearchParams = <T extends object>(params: T) =>
  Object.fromEntries(
    Object.entries(params).map(([key, value]) => [
      key,
      Array.isArray(value) ? value[0] : value,
    ]),
  ) as T;
