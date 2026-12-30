import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "@/lib/auth";
import { LoginForm } from "@/components/admin/LoginForm";
import { isWebAuthnPasskeyEnabled } from "@/lib/webauthn-config";
import { isPasswordLoginAllowed } from "@/lib/admin-security-settings";

const adminEmail = process.env.ADMIN_EMAIL || "kyawzawhein";

export const dynamic = "force-dynamic";

export default async function LoginPage() {
  const session = await getServerSession(authOptions);
  if (session) redirect("/admin");

  const passkeyLoginEnabled = isWebAuthnPasskeyEnabled();
  let passwordLoginEnabled = true;
  try {
    passwordLoginEnabled = await isPasswordLoginAllowed();
  } catch {
    passwordLoginEnabled = true;
  }

  return (
    <div className="flex min-h-[70vh] items-center justify-center">
      <LoginForm
        adminEmail={adminEmail}
        passkeyLoginEnabled={passkeyLoginEnabled}
        passwordLoginEnabled={passwordLoginEnabled}
      />
    </div>
  );
}