import { requireAdminMutation, UnauthorizedError } from "@/lib/requireAdmin";

/** Server-action guard for portfolio CMS mutations (auth + CSRF / same-origin). */
export async function requireAdmin() {
  try {
    const session = await requireAdminMutation();
    if (session.user?.role !== "admin") {
      throw new Error("Unauthorized");
    }
    return session;
  } catch (e) {
    if (e instanceof UnauthorizedError) {
      throw new Error("Unauthorized");
    }
    throw e;
  }
}