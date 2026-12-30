import { defineConfig, devices } from "@playwright/test";

const port = Number(process.env.PLAYWRIGHT_PORT || 3100);
/** localhost is required for WebAuthn RP ID in Chromium (IPs are rejected). */
const baseURL = `http://localhost:${port}`;

export default defineConfig({
  testDir: "e2e",
  fullyParallel: false,
  retries: 0,
  workers: 1,
  reporter: "list",
  use: {
    baseURL,
    trace: "on-first-retry"
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
<<<<<<< HEAD
    command: `npx prisma db push && npm run prisma:seed && npm run build && npx next start -p ${port}`,
    url: baseURL,
    reuseExistingServer: !process.env.CI,
    timeout: 300_000,
=======
    command: `npx prisma migrate deploy && npx prisma db push && npm run prisma:seed && npm run build && npx next start -p ${port}`,
    url: baseURL,
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
>>>>>>> origin/qa
    env: {
      ...process.env,
      DATABASE_URL: process.env.DATABASE_URL || "file:./e2e.db",
      NEXTAUTH_URL: baseURL,
      NEXTAUTH_SECRET:
        process.env.NEXTAUTH_SECRET || "e2e-nextauth-secret-at-least-32-characters-long",
      ADMIN_EMAIL: process.env.ADMIN_EMAIL || "admin@example.com",
      ADMIN_PASSWORD: "",
      ADMIN_PASSWORD_HASH:
        process.env.ADMIN_PASSWORD_HASH ||
        "$2a$12$y/FEIXJj8oqQVLUxpfRI4eD/94GjA9jR4Q9kndT4s7KvkE4J5rave",
      VISITOR_HASH_SALT:
        process.env.VISITOR_HASH_SALT || "e2e-visitor-salt-at-least-32-characters-long-value",
<<<<<<< HEAD
      NEXT_PUBLIC_SITE_URL: baseURL,
      WEBAUTHN_RP_ID: process.env.WEBAUTHN_RP_ID || "localhost",
      WEBAUTHN_ORIGINS: process.env.WEBAUTHN_ORIGINS || baseURL
=======
      ENGAGEMENT_HASH_SALT:
        process.env.ENGAGEMENT_HASH_SALT || "e2e-engagement-salt-at-least-32-chars-long",
      NEXT_PUBLIC_TURNSTILE_SITE_KEY:
        process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || "1x00000000000000000000AA",
      TURNSTILE_SECRET_KEY:
        process.env.TURNSTILE_SECRET_KEY || "1x0000000000000000000000000000000AA",
      NEXT_PUBLIC_SITE_URL: baseURL,
      CI: process.env.CI || "true"
>>>>>>> origin/qa
    }
  }
});
