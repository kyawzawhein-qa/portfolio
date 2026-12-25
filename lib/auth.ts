import type { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import {
  assertAdminAuthConfigured,
  getNextAuthSecretOrThrow,
  isAdminAuthEnabled
} from "@/lib/auth-secrets";
import { verifyAdminPassword } from "@/lib/auth-credentials";
import {
  checkAdminLoginAllowed,
  clearAdminLoginFailures,
  recordAdminLoginFailure
} from "@/lib/admin-login-throttle";
import { getClientIpFromHeaders } from "@/lib/client-ip";

const adminUsername = process.env.ADMIN_EMAIL || "kyawzawhein";
function getThrottlePepper(): string {
  try {
    return getNextAuthSecretOrThrow();
  } catch {
    return "admin-login-throttle-disabled";
  }
}

function clientIpFromAuthorizeRequest(
  req: { headers?: Record<string, string | string[] | undefined> } | undefined
): string {
  if (!req?.headers) return "unknown";
  const headers = new Headers();
  for (const [key, value] of Object.entries(req.headers)) {
    if (value === undefined) continue;
    if (Array.isArray(value)) {
      for (const v of value) headers.append(key, v);
    } else {
      headers.set(key, value);
    }
  }
  return getClientIpFromHeaders(headers) ?? "unknown";
}

export const authOptions: NextAuthOptions = {
  secret: (() => {
    try {
      return getNextAuthSecretOrThrow();
    } catch {
      return process.env.NEXTAUTH_SECRET;
    }
  })(),
  session: { strategy: "jwt" },
  pages: { signIn: "/login" },
  providers: [
    CredentialsProvider({
      name: "Credentials",
      credentials: {
        email: { label: "Username", type: "text" },
        password: { label: "Password", type: "password" }
      },
      async authorize(credentials, req) {
        if (!isAdminAuthEnabled()) {
          return null;
        }

        const ip = clientIpFromAuthorizeRequest(req);
        const throttle = await checkAdminLoginAllowed(ip, getThrottlePepper());
        if (!throttle.allowed) {
          return null;
        }

        if (!credentials?.email || !credentials.password) {
          await recordAdminLoginFailure(ip, getThrottlePepper());
          return null;
        }

        const okUsername = credentials.email === adminUsername;
        const okPassword = await verifyAdminPassword(credentials.password);
        if (!okUsername || !okPassword) {
          await recordAdminLoginFailure(ip, getThrottlePepper());
          return null;
        }

        await clearAdminLoginFailures(ip, getThrottlePepper());
        return { id: "admin", email: adminUsername, name: "Admin" };
      }
    })
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) token.role = "admin";
      return token;
    },
    async session({ session, token }) {
      if (session.user) session.user.role = token.role;
      return session;
    }
  }
};

export function ensureAdminAuthReady(): void {
  assertAdminAuthConfigured();
}