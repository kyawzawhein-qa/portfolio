import { describe, expect, it } from "vitest";
import { verifyAdminPassword } from "@/lib/auth-credentials";

describe("verifyAdminPassword", () => {
  it("rejects plaintext-only in production", async () => {
    const ok = await verifyAdminPassword("changeme", {
      NODE_ENV: "production",
      ADMIN_PASSWORD: "changeme",
      ADMIN_PASSWORD_HASH: ""
    });
    expect(ok).toBe(false);
  });

  it("allows bcrypt hash in production", async () => {
    const hash = "$2a$12$OXTTAGllVjf/uL4HDn9SzuYsjZr/CI6gn8fga81tUzEd33JJ8J.I2";
    const ok = await verifyAdminPassword("password", {
      NODE_ENV: "production",
      ADMIN_PASSWORD_HASH: hash
    });
    expect(ok).toBe(true);
  });

  it("allows plaintext in non-production when hash unset", async () => {
    const ok = await verifyAdminPassword("local-only-pass", {
      NODE_ENV: "development",
      ADMIN_PASSWORD: "local-only-pass"
    });
    expect(ok).toBe(true);
  });

  it("rejects placeholder plaintext in development", async () => {
    const ok = await verifyAdminPassword("changeme", {
      NODE_ENV: "development",
      ADMIN_PASSWORD: "changeme"
    });
    expect(ok).toBe(false);
  });
});