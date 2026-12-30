import { describe, expect, it } from "vitest";
import { assertValidMutationOrigin, CsrfOriginError } from "@/lib/admin-csrf";

describe("assertValidMutationOrigin", () => {
  const env = {
    NEXTAUTH_URL: "http://localhost:3100",
    WEBAUTHN_ORIGINS: "http://localhost:3100",
    NODE_ENV: "test"
  } as NodeJS.ProcessEnv;

  it("rejects when both Origin and Referer are missing", () => {
    const req = new Request("http://localhost:3100/api/x", { method: "POST" });
    expect(() => assertValidMutationOrigin(req, env)).toThrow(CsrfOriginError);
  });

  it("allows a matching Origin", () => {
    const req = new Request("http://localhost:3100/api/x", {
      method: "POST",
      headers: { Origin: "http://localhost:3100" }
    });
    expect(() => assertValidMutationOrigin(req, env)).not.toThrow();
  });

  it("allows a matching Referer when Origin is absent", () => {
    const req = new Request("http://localhost:3100/api/x", {
      method: "POST",
      headers: { Referer: "http://localhost:3100/admin/security" }
    });
    expect(() => assertValidMutationOrigin(req, env)).not.toThrow();
  });
});