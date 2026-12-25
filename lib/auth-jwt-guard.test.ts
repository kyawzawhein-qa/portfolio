import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import { decode, encode } from "next-auth/jwt";
import { getServerSession } from "next-auth";

vi.mock("next-auth", () => ({
  getServerSession: vi.fn()
}));

const mockedGetServerSession = vi.mocked(getServerSession);

const PLACEHOLDER_SECRET = "generate-a-long-random-string";

describe("auth JWT fail-closed with weak signing secret", () => {
  beforeEach(() => {
    vi.resetModules();
    mockedGetServerSession.mockReset();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("resolveAuthSigningSecret is undefined in non-production when secret is a placeholder", async () => {
    const { resolveAuthSigningSecret } = await import("@/lib/auth-secrets");
    expect(
      resolveAuthSigningSecret({
        NODE_ENV: "development",
        NEXTAUTH_SECRET: PLACEHOLDER_SECRET,
        ADMIN_PASSWORD: "local-dev-password-not-placeholder"
      })
    ).toBeUndefined();
  });

  it("throws in production when NEXTAUTH_SECRET is a placeholder", async () => {
    const { resolveAuthSigningSecret } = await import("@/lib/auth-secrets");
    expect(() =>
      resolveAuthSigningSecret({
        NODE_ENV: "production",
        NEXTAUTH_SECRET: PLACEHOLDER_SECRET,
        ADMIN_PASSWORD_HASH: "$2a$12$y/FEIXJj8oqQVLUxpfRI4eD/94GjA9jR4Q9kndT4s7KvkE4J5rave"
      })
    ).toThrow(/placeholder/i);
  });

  it("rejects JWT forged with placeholder secret when signing secret is unresolved", async () => {
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("NEXTAUTH_SECRET", PLACEHOLDER_SECRET);
    vi.stubEnv("ADMIN_PASSWORD", "local-dev-password-not-placeholder");

    const { authOptions } = await import("@/lib/auth");
    expect(authOptions.secret).toBeUndefined();

    const forged = await encode({
      token: { role: "admin", sub: "admin", email: "admin@example.com" },
      secret: PLACEHOLDER_SECRET
    });

    await expect(
      decode({ token: forged, secret: authOptions.secret as unknown as string })
    ).rejects.toThrow();
  });

  it("getAdminSession and requireAdminApi reject sessions when NextAuth returns none", async () => {
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("NEXTAUTH_SECRET", PLACEHOLDER_SECRET);
    vi.stubEnv("ADMIN_PASSWORD", "local-dev-password-not-placeholder");

    mockedGetServerSession.mockResolvedValue(null);

    const { getAdminSession, requireAdminApi, UnauthorizedError, ForbiddenError } = await import(
      "@/lib/requireAdmin"
    );

    expect(await getAdminSession()).toBeNull();
    await expect(requireAdminApi()).rejects.toBeInstanceOf(UnauthorizedError);

    mockedGetServerSession.mockResolvedValue({
      user: { email: "admin@example.com", role: "admin" }
    } as never);
    expect((await getAdminSession())?.user?.role).toBe("admin");

    mockedGetServerSession.mockResolvedValue({
      user: { email: "admin@example.com", role: "user" }
    } as never);
    expect(await getAdminSession()).toBeNull();
    await expect(requireAdminApi()).rejects.toBeInstanceOf(ForbiddenError);
  });

  it("rejects forged JWT in production when signing secret cannot be resolved", async () => {
    const { resolveAuthSigningSecret } = await import("@/lib/auth-secrets");
    expect(() =>
      resolveAuthSigningSecret({
        NODE_ENV: "production",
        NEXTAUTH_SECRET: PLACEHOLDER_SECRET,
        ADMIN_PASSWORD_HASH: "$2a$12$y/FEIXJj8oqQVLUxpfRI4eD/94GjA9jR4Q9kndT4s7KvkE4J5rave"
      })
    ).toThrow();

    const forged = await encode({
      token: { role: "admin", sub: "admin" },
      secret: PLACEHOLDER_SECRET
    });

    await expect(decode({ token: forged, secret: undefined as unknown as string })).rejects.toThrow();
  });
});