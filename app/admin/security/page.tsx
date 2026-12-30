import { AdminSecurityPanel } from "@/components/admin/security/AdminSecurityPanel";
import { adminMuted, adminPageTitle } from "@/lib/admin-ui";

export default function AdminSecurityPage() {
  return (
    <div className="space-y-4">
      <div>
        <h1 className={adminPageTitle}>Security</h1>
        <p className={adminMuted}>Manage passkeys and sign-in options.</p>
      </div>
      <AdminSecurityPanel />
    </div>
  );
}