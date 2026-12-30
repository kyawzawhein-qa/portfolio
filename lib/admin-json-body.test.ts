import { describe, expect, it } from "vitest";
import { InvalidJsonBodyError, readAdminJsonBody } from "@/lib/admin-json-body";

describe("readAdminJsonBody", () => {
  it("throws on invalid JSON", async () => {
    const req = new Request("http://localhost/x", { method: "POST", body: "not-json" });
    await expect(readAdminJsonBody(req)).rejects.toBeInstanceOf(InvalidJsonBodyError);
  });

  it("parses valid JSON", async () => {
    const req = new Request("http://localhost/x", {
      method: "POST",
      body: JSON.stringify({ a: 1 })
    });
    await expect(readAdminJsonBody<{ a: number }>(req)).resolves.toEqual({ a: 1 });
  });
});