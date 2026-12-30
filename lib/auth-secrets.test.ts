import { describe, expect, it } from "vitest";
import {
  getAuthConfigIssues,
  isAdminAuthEnabled,
  isPlaceholderAdminPassword,
  isPlaceholderAdminPasswordHash,
  isPlaceholderNextAuthSecret,
  resolveAuthSigningSecret
} from "@/lib/auth-secrets";

const VALID_SECRET = "abcdefghijklmnopqrstuvwxyz012345";
const VALID_BCRYPT = "$2a$12$y/FEIXJj8oqQVLUxpfRI4eD/94GjA9jR4Q9kndT4s7KvkE4J5rave";

describe("auth-secrets placeholders", () => {
  it("does not return placeholder secrets for JWT signing", () => {
    expect(
      resolveAuthSigningSecret({
        NODE_ENV: "development",
        NEXTAUTH_SECRET: "generate-a-long-random-string"
      })
    ).toBeUndefined();
  });

  it("flags known weak NEXTAUTH_SECRET values", () => {
    expect(isPlaceholderNextAuthSecret("")).toBe(true);
    expect(isPlaceholderNextAuthSecret("generate-a-long-random-string")).toBe(true);
    expect(isPlaceholderNextAuthSecret("short")).toBe(true);
    expect(isPlaceholderNextAuthSecret(VALID_SECRET)).toBe(false);
  });

  it("flags placeholder admin passwords", () => {
    expect(isPlaceholderAdminPassword("changeme")).toBe(true);
    expect(isPlaceholderAdminPassword("real-local-dev-password")).toBe(false);
  });

  it("flags invalid or placeholder bcrypt hashes", () => {
    expect(isPlaceholderAdminPasswordHash("changeme-bcrypt-hash")).toBe(true);
    expect(isPlaceholderAdminPasswordHash("not-a-bcrypt")).toBe(true);
    expect(isPlaceholderAdminPasswordHash(VALID_BCRYPT)).toBe(false);
  });

  it("requires bcrypt hash in production", () => {
    const issues = getAuthConfigIssues(
      {
        NODE_ENV: "production",
        NEXTAUTH_SECRET: VALID_SECRET,
        ADMIN_PASSWORD: "super-secret"
      },
      { production: true }
    );
    expect(issues.some((i) => i.code === "missing_admin_hash_production")).toBe(true);
    expect(
      isAdminAuthEnabled({
        NODE_ENV: "production",
        NEXTAUTH_SECRET: VALID_SECRET,
        ADMIN_PASSWORD_HASH: VALID_BCRYPT
      })
    ).toBe(true);
  });
});