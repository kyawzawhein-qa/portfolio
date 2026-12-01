import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

export async function requireBlogUploadAdmin(): Promise<{ email: string }> {
  const session = await getServerSession(authOptions);
  const user = session?.user as { email?: string; role?: string } | undefined;
  if (!user?.email || user.role !== "admin") {
    throw new Error("Unauthorized");
  }
  return { email: user.email };
}