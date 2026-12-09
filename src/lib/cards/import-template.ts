import { Workbook } from "exceljs";

const headers = [
  "Producto", "Numeracion", "Codigo", "Coste", "Rareza", "Name", "Tipo", "Rotacion",
  "Fuerza", "Defensa", "Arquetipo", "Precios", "Efecto", "Keyword",
];

type CatalogName = "Rareza" | "Tipo" | "Arquetipo" | "Keyword";
type Catalogs = Record<CatalogName, { name: string }[]>;

export async function buildCardImportTemplate(catalogs: Catalogs) {
  const workbook = new Workbook();
  const cards = workbook.addWorksheet("Cartas", { views: [{ state: "frozen", ySplit: 1 }] });
  const guide = workbook.addWorksheet("Instrucciones");
  const lists = workbook.addWorksheet("Catalogos", { state: "hidden" });
  cards.addRow(headers);
  cards.getRow(1).height = 25;
  headers.forEach((name, index) => {
    const cell = cards.getCell(1, index + 1);
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: index < 8 ? "FF582C80" : "FF475569" } };
    cell.font = { bold: true, color: { argb: "FFFFFFFF" } };
    cards.getColumn(index + 1).width = name === "Efecto" ? 60 : 23;
  });
  for (const index of [2, 3]) cards.getColumn(index).numFmt = "@";

  guide.getColumn(1).width = 24;
  guide.getColumn(2).width = 93;
  guide.addRows([
    ["Importar cartas", "Completa la hoja Cartas desde la fila 2. Conserva los encabezados."],
    ["Obligatorias · morado", headers.slice(0, 8).join(", ")],
    ["Opcionales · gris", headers.slice(8).join(", ")],
    ["Producto", "Escribe el nombre del producto registrado o su código."],
    ["Numeracion", "Número de la carta dentro del producto, por ejemplo 001."],
    ["Codigo", "IDD numérico de la carta. Conserva los ceros iniciales."],
    ["Catálogos", "Elige un valor de la lista o escribe varios separados por comas."],
    ["Imagen en el ZIP", "Para el producto OYT, numeración 001 e IDD 5414, usa OYT-001-5414.webp."],
  ]);
  guide.getRow(1).font = { bold: true };

  (Object.keys(catalogs) as CatalogName[]).forEach((name, index) => {
    const values = catalogs[name];
    if (!values.length) return;
    const column = lists.getColumn(index + 1);
    column.values = [name, ...values.map(value => value.name)];
    const rangeName = `Opciones${name}`;
    workbook.definedNames.add(`Catalogos!$${column.letter}$2:$${column.letter}$${values.length + 1}`, rangeName);
    const sheetColumn = headers.indexOf(name) + 1;
    for (let row = 2; row <= 2001; row++) {
      cards.getCell(row, sheetColumn).dataValidation = {
        type: "list", formulae: [rangeName], allowBlank: true, showErrorMessage: false,
      };
    }
  });
  return workbook.xlsx.writeBuffer();
}
