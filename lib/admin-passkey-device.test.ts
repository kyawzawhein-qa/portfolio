import { describe, expect, it } from "vitest";
import { sanitizePasskeyDeviceName } from "@/lib/admin-passkey-device";

describe("sanitizePasskeyDeviceName", () => {
  it("trims and caps length at 64", () => {
    expect(sanitizePasskeyDeviceName(`  ${"a".repeat(80)}  `).length).toBe(64);
  });

  it("strips control characters", () => {
    expect(sanitizePasskeyDeviceName("La\u0000ptop")).toBe("Laptop");
  });
});