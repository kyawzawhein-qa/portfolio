import Link from "next/link";
import { requireAdmin } from "@/lib/requireAdmin";
import { SignOutButton } from "@/components/admin/SignOutButton";
import { adminNavLink } from "@/lib/admin-ui";
import { BarChart3, FileText, LayoutDashboard, MessageSquare, Shield } from "lucide-react";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();

  return (
    <div className="space-y-6">
      <header className="glass-card flex flex-col gap-4 p-4 md:flex-row md:items-center md:justify-between">
        <nav className="flex flex-wrap items-center gap-2 text-sm">
          <Link href="/admin" className={adminNavLink}>
            <LayoutDashboard className="h-4 w-4" />
            Dashboard
          </Link>
          <Link href="/admin/blog" className={adminNavLink}>
            <FileText className="h-4 w-4" />
            Blog
          </Link>
          <Link href="/admin/blog/comments" className={adminNavLink}>
            <MessageSquare className="h-4 w-4" />
            Comments
          </Link>
          <Link href="/admin/analytics" className={adminNavLink}>
            <BarChart3 className="h-4 w-4" />
            Analytics
          </Link>
          <Link href="/admin/security" className={adminNavLink}>
            <Shield className="h-4 w-4" />
            Security
          </Link>
        </nav>
        <SignOutButton />
      </header>
      {children}
    </div>
  );
}