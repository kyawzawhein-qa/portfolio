# Kyaw Zaw Hein — Personal Site

**Live at [kyawzawhein.com](https://kyawzawhein.com)** — a QA engineer portfolio with a CMS-style admin panel, DB-backed blog editor, unique visitor counter, and Playwright smoke tests.

Maintained by [Kyaw Zaw Hein](https://github.com/kyawzawhein-qa) (`kyawzawhein-qa`).

## What's here

| Route | Purpose |
| --- | --- |
| [`/`](https://kyawzawhein.com) | Public portfolio (SQLite via Prisma): hero, metrics, market signals, capability map, skills, projects, experience flip-cards, education, testimonials, certifications, contact form. Light/dark theme toggle. |
| [`/blog`](https://kyawzawhein.com/blog) | Public blog — merged database posts (admin CMS) and Markdown under `content/blog` |
| [`/feed.xml`](https://kyawzawhein.com/feed.xml) | Blog RSS feed |
| [`/login`](https://kyawzawhein.com/login) | NextAuth credentials sign-in |
| [`/admin`](https://kyawzawhein.com/admin) | Session-protected dashboard with `requireAdmin()` on mutations: profile (image/resume upload), projects, experience, education, skills, metrics, market signals, delivery map, testimonials, certifications, contact inbox |
| [`/admin/blog`](https://kyawzawhein.com/admin/blog) | Blog CMS — Markdown with preview, optional cover image, inline image upload, slug validation, draft/publish |

**SEO:** Open Graph metadata, robots, sitemap, Person JSON-LD, RSS alternate link.

**Visitor counter:** hashed IPs with `VISITOR_HASH_SALT` (`UniqueVisitor` model); display survives client navigations via session storage and server sync.

## Tech stack

![Next.js](https://img.shields.io/badge/Next.js-14-black?logo=next.js)
![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind-3-38B2AC?logo=tailwind-css&logoColor=white)
![Prisma](https://img.shields.io/badge/Prisma-5-2D3748?logo=prisma)
![SQLite](https://img.shields.io/badge/SQLite-file%3Adev.db-003B57?logo=sqlite)
![NextAuth.js](https://img.shields.io/badge/NextAuth.js-4-000000)

Runtime dependencies also include `bcryptjs`, `lucide-react`, `gray-matter`, `rehype-sanitize`, and `sharp` (blog image processing).

## Quick start

**Requirements:** Node.js 18+ and npm.

```bash
git clone https://github.com/kyawzawhein-qa/portfolio.git
cd portfolio
npm install
cp .env.example .env
npm run prisma:generate
npm run prisma:db-push
npm run prisma:seed
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Sign in at `/login` to reach `/admin`.

Other scripts: `npm run build`, `npm run start`, `npm run lint`, `npm run test`, `npm run typecheck`, `npm run blog:cleanup-orphans` (dry run), `npm run blog:cleanup-orphans:apply`.

### Blog images (admin)

1. Sign in and open **Admin → Blog** → create or edit a post.
2. **Cover image:** use **Upload** / **Replace** / **Remove**, set alt text, then save the post.
3. **Inline images:** in the Markdown editor, click **Insert image**, pick a file — the app uploads to `/api/blog/images`, optimizes with Sharp (WebP, max width 1600px), and inserts `![alt](/uploads/blog/<hash>.webp)` at the cursor.
4. Allowed types: JPEG, PNG, WebP, GIF (first frame). Max upload 5 MB; stored files are capped near 200 KB each. SVG is rejected.

**On the server (VPS):** files live at `public/uploads/blog/` inside the app directory (e.g. `/var/www/kyawzawhein.com/public/uploads/blog` or the QA path). Deploy keeps this folder; git only tracks `public/uploads/blog/.gitkeep`. On the VPS, Caddy serves `/uploads/*` directly with long-lived cache headers so Cloudflare can cache content-hashed blog filenames.

**Quota:** set `BLOG_UPLOAD_QUOTA_MB` (default `500`) to cap total disk for blog images; uploads over quota fail with a clear error. Orphan files (not referenced in any post body or cover) can be listed or removed with `npm run blog:cleanup-orphans` / `blog:cleanup-orphans:apply`.

### Environment variables

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | Prisma SQLite URL, e.g. `file:./dev.db` |
| `NEXTAUTH_URL` | App URL for NextAuth |
| `NEXTAUTH_SECRET` | Session signing secret |
| `ADMIN_EMAIL` | Admin username at login |
| `ADMIN_PASSWORD` | Local dev only when hash is unset (never use placeholders) |
| `ADMIN_PASSWORD_HASH` | **Required in production** — `node scripts/hash-admin-password.cjs 'your-password'` |
| `VISITOR_HASH_SALT` | Salt for visitor IP hashing (required in production) |
| `NEXT_PUBLIC_SITE_URL` | Canonical/RSS base URL (also used for absolute `og:image` / Twitter card URLs) |
| `BLOG_UPLOAD_QUOTA_MB` | Optional cap on total megabytes under `public/uploads/blog` (default `500`) |

**Before any public deploy:** set strong, unique secrets. Never commit `.env`.

### Playwright smoke tests

```bash
npx playwright install chromium
npm run test:e2e
```

## Deploy

GitHub Actions (SCP + PM2):

- `main` → `kyawzawhein.com` (port 3001, `portfolio-main`)
- `qa` → `test.kyawzawhein.com` (port 3000, `portfolio-qa`)

Default branch for staging is `qa`; `main` tracks production.
