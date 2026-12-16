"use server";

import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { PLAYER_ROLES } from "@/models/roles.models";
import { SearchUsersSchema, SearchUsersInput } from "@/schemas";
import { textContains } from "@/utils/text-filter";

export async function searchUsersAction(input: SearchUsersInput) {
  try {
    const session = await auth();
    if (session?.user?.role !== "admin" && session?.user?.role !== "store") {
      throw new Error("No autorizado");
    }

    const { search } = SearchUsersSchema.parse(input);
    if (!search) return [];

    const users = await prisma.user.findMany({
      where: {
        OR: [
          {
            nickname: textContains(search),
          },
          {
            name: textContains(search),
          },
          {
            lastname: textContains(search),
          },
        ],
        role: { in: PLAYER_ROLES },
      },
      select: {
        id: true,
        nickname: true,
        name: true,
        lastname: true,
        image: true,
      },
      take: 10,
    });

    if (users.length === 0) return [];

    return users;
  } catch (error) {
    // Log interno para debugging (server only)
    console.error("[searchUsersAction]", error);

    // Error controlado hacia el cliente
    throw new Error(
      error instanceof Error ? error.message : "Error al buscar usuarios"
    );
  }
}
