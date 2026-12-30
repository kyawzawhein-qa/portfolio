import { describe, expect, it } from "vitest";
import { createReauthCookieValue, parseReauthCookieValue } from "@/lib/admin-reauth";

const env = {
  NEXTAUTH_SECRET: "test-nextauth-secret-at-least-32-characters-long",
  NODE_ENV: "test"
} as NodeJS.ProcessEnv;

describe("re-auth cookie binding", () => {
  it("rejects cookie when bind key does not match session", () => {
    const cookie = createReauthCookieValue("jti:session-a", env);
    expect(parseReauthCookieValue(cookie, "jti:session-b", env).valid).toBe(false);
  });

  it("accepts cookie for the same bind key", () => {
    const cookie = createReauthCookieValue("jti:session-a", env);
    expect(parseReauthCookieValue(cookie, "jti:session-a", env).valid).toBe(true);
  });
});