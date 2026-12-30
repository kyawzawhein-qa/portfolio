import { AdminSecurityPanel } from "@/components/admin/security/AdminSecurityPanel";

export default function AdminSecurityPage() {
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold">Security</h1>
        <p className="text-sm text-slate-400">Manage passkeys and sign-in options.</p>
      </div>
      <AdminSecurityPanel />
    </div>
  );
}