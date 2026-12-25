import { ForbiddenError, requireAdminApi } from "@/lib/requireAdmin";

export async function requireBlogUploadAdmin(): Promise<{ email: string }> {
  const session = await requireAdminApi();
  const email = session.user?.email;
  if (!email) throw new ForbiddenError();
  return { email };
}