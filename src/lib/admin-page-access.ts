import { redirect } from "next/navigation";
import { auth } from "@/auth";

type StaffRole = "admin" | "store" | "news";

// Segunda comprobación además del middleware, con el rol actual de la base.
export async function requireAdminPage(roles: StaffRole[] = ["admin"]) {
  const session = await auth();
  if (!session?.user) redirect("/auth/session/refresh");
  if (!roles.some((role) => role === session.user.role)) redirect("/");
  return session;
}
