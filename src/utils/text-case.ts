// Pone en mayúscula la primera letra de cada palabra y deja el resto igual,
// para no dañar siglas ni nombres escritos con mayúsculas internas.
export const toTitleCase = (value: string) =>
  value.replace(/(^|\s)(\p{L})/gu, (_, space: string, letter: string) =>
    `${space}${letter.toLocaleUpperCase("es")}`,
  );
