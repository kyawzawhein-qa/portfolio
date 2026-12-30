/**
 * Auth credential validation — fail closed when env contains known placeholders or weak values.
 */

const PLACEHOLDER_NEXTAUTH_SECRETS = new Set(
  ["", "generate-a-long-random-string", "changeme", "your-secret-here", "secret"].map((s) =>
    s.toLowerCase()
  )
);

const PLACEHOLDER_ADMIN_PASSWORDS = new Set(
  ["", "changeme", "password", "admin", "123456"].map((s) => s.toLowerCase())
);

const PLACEHOLDER_ADMIN_HASH_MARKERS = [
  "changeme-bcrypt-hash",
  "your-bcrypt-hash",
  "replace-me"
];

const MIN_NEXTAUTH_SECRET_LENGTH = 32;

export type AuthConfigIssue = {
  code:
    | "missing_nextauth_secret"
    | "weak_nextauth_secret"
    | "placeholder_nextauth_secret"
    | "missing_admin_credential"
    | "placeholder_admin_password"
    | "missing_admin_hash_production"
    | "placeholder_admin_hash";
  message: string;
};

function normalizeSecret(value: string | undefined): string {
  return (value ?? "").trim();
}

export function isPlaceholderNextAuthSecret(value: string | undefined): boolean {
  const normalized = normalizeSecret(value);
  if (!normalized) return true;
  if (normalized.length < MIN_NEXTAUTH_SECRET_LENGTH) return true;
  if (PLACEHOLDER_NEXTAUTH_SECRETS.has(normalized.toLowerCase())) return true;
  return false;
}

export function isPlaceholderAdminPassword(value: string | undefined): boolean {
  const normalized = normalizeSecret(value);
  if (!normalized) return true;
  return PLACEHOLDER_ADMIN_PASSWORDS.has(normalized.toLowerCase());
}

export function isPlaceholderAdminPasswordHash(value: string | undefined): boolean {
  const normalized = normalizeSecret(value);
  if (!normalized) return true;
  const lower = normalized.toLowerCase();
  if (PLACEHOLDER_ADMIN_PASSWORDS.has(lower)) return true;
  for (const marker of PLACEHOLDER_ADMIN_HASH_MARKERS) {
    if (lower.includes(marker)) return true;
  }
  // bcrypt modular crypt format: $2a$12$...
  if (!/^\$2[aby]\$\d{2}\$[./A-Za-z0-9]{53}$/.test(normalized)) return true;
  return false;
}

export function getAuthConfigIssues(
  env: NodeJS.ProcessEnv = process.env,
  opts?: { production?: boolean }
): AuthConfigIssue[] {
  const production = opts?.production ?? env.NODE_ENV === "production";
  const issues: AuthConfigIssue[] = [];

  const nextAuthSecret = normalizeSecret(env.NEXTAUTH_SECRET);
  if (!nextAuthSecret) {
    issues.push({
      code: "missing_nextauth_secret",
      message:
        "NEXTAUTH_SECRET is unset. Generate one with: openssl rand -base64 32"
    });
  } else if (nextAuthSecret.length < MIN_NEXTAUTH_SECRET_LENGTH) {
    issues.push({
      code: "weak_nextauth_secret",
      message: `NEXTAUTH_SECRET must be at least ${MIN_NEXTAUTH_SECRET_LENGTH} characters.`
    });
  } else if (PLACEHOLDER_NEXTAUTH_SECRETS.has(nextAuthSecret.toLowerCase())) {
    issues.push({
      code: "placeholder_nextauth_secret",
      message: "NEXTAUTH_SECRET is a known placeholder and must be replaced."
    });
  }

  const adminHash = normalizeSecret(env.ADMIN_PASSWORD_HASH);
  const adminPassword = normalizeSecret(env.ADMIN_PASSWORD);

  if (production) {
    if (isPlaceholderAdminPasswordHash(adminHash)) {
      issues.push({
        code: "missing_admin_hash_production",
        message:
          "ADMIN_PASSWORD_HASH must be set in production (bcrypt). Run: node scripts/hash-admin-password.cjs 'your-password'"
      });
    }
  } else {
    const hashOk = adminHash && !isPlaceholderAdminPasswordHash(adminHash);
    const plainOk = adminPassword && !isPlaceholderAdminPassword(adminPassword);
    if (!hashOk && !plainOk) {
      if (isPlaceholderAdminPassword(adminPassword)) {
        issues.push({
          code: "placeholder_admin_password",
          message: "ADMIN_PASSWORD is a known placeholder. Set ADMIN_PASSWORD_HASH or a non-placeholder password."
        });
      } else {
        issues.push({
          code: "missing_admin_credential",
          message: "Set ADMIN_PASSWORD_HASH (preferred) or ADMIN_PASSWORD for local development."
        });
      }
    }
  }

  return issues;
}

export function isAdminAuthEnabled(env: NodeJS.ProcessEnv = process.env): boolean {
  return getAuthConfigIssues(env).length === 0;
}

export function assertAdminAuthConfigured(): void {
  const issues = getAuthConfigIssues();
  if (issues.length === 0) return;
  const detail = issues.map((i) => i.message).join(" ");
  throw new Error(`Admin authentication is disabled: ${detail}`);
}

export function getNextAuthSecretOrThrow(env: NodeJS.ProcessEnv = process.env): string {
  const secret = normalizeSecret(env.NEXTAUTH_SECRET);
  if (isPlaceholderNextAuthSecret(secret)) {
    throw new Error(
      "NEXTAUTH_SECRET is missing, too short, or a known placeholder. Admin sessions are disabled until it is fixed."
    );
  }
  return secret;
}

/**
 * Secret used for NextAuth JWT sign/verify. Never returns a weak/placeholder value.
 * Production: throws so the process cannot boot with a forgeable secret.
 * Non-production: undefined so no session JWT validates until configured.
 */
export function resolveAuthSigningSecret(env: NodeJS.ProcessEnv = process.env): string | undefined {
  try {
    return getNextAuthSecretOrThrow(env);
  } catch (err) {
    if (env.NODE_ENV === "production") {
      throw err;
    }
    return undefined;
  }
}