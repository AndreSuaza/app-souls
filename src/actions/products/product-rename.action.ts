"use server";

import { z } from "zod";
import { auth } from "@/auth";
import { advanceRename, readRename } from "@/lib/product-rename";

async function authorizedId(value: string) {
  if ((await auth())?.user?.role !== "admin") throw new Error("No autorizado");
  return z.string().regex(/^[a-f0-9]{24}$/i).parse(value);
}

export async function getProductRenameStatusAction(id: string) {
  return readRename(await authorizedId(id));
}

export async function advanceProductRenameAction(id: string) {
  return advanceRename(await authorizedId(id));
}
