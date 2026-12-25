import { describe, expect, it, vi, beforeEach } from "vitest";
import { getAdminSession, UnauthorizedError, ForbiddenError } from "@/lib/requireAdmin";
import { getServerSession } from "next-auth";

vi.mock("next-auth", () => ({
  getServerSession: vi.fn()
}));

const mockedGetServerSession = vi.mocked(getServerSession);

describe("requireAdmin role check", () => {
  beforeEach(() => {
    mockedGetServerSession.mockReset();
  });

  it("returns null without session", async () => {
    mockedGetServerSession.mockResolvedValue(null);
    expect(await getAdminSession()).toBeNull();
  });

  it("returns null when role is not admin", async () => {
    mockedGetServerSession.mockResolvedValue({
      user: { email: "x@y.com", role: "user" }
    } as never);
    expect(await getAdminSession()).toBeNull();
  });

  it("returns session for admin role", async () => {
    const session = { user: { email: "admin@example.com", role: "admin" } };
    mockedGetServerSession.mockResolvedValue(session as never);
    expect(await getAdminSession()).toEqual(session);
  });

  it("UnauthorizedError and ForbiddenError names", () => {
    expect(new UnauthorizedError().name).toBe("UnauthorizedError");
    expect(new ForbiddenError().name).toBe("ForbiddenError");
  });
});