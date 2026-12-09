import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { buildCardImportTemplate } from "@/lib/cards/import-template";

export async function GET() {
  const session = await auth();
  if (session?.user?.role !== "admin") return new Response(null, { status: 403 });
  const options = { select: { name: true }, orderBy: { name: "asc" } } as const;
  const [Rareza, Tipo, Arquetipo, Keyword] = await Promise.all([
    prisma.rarity.findMany(options), prisma.type.findMany(options),
    prisma.archetype.findMany(options), prisma.keyword.findMany(options),
  ]);
  const bytes = await buildCardImportTemplate({ Rareza, Tipo, Arquetipo, Keyword });
  return new Response(new Uint8Array(bytes), { headers: {
    "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    "Content-Disposition": 'attachment; filename="plantilla-cartas.xlsx"',
    "Cache-Control": "private, no-store",
  } });
}
