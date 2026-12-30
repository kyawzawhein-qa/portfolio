import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "@/lib/auth";

/** Server-side admin role gate for `/admin/analytics` (middleware does not cover API routes). */
export async function requireAdminAnalyticsRole() {
  const session = await getServerSession(authOptions);
  if (!session?.user || session.user.role !== "admin") {
    redirect("/login");
  }
  return session;
}