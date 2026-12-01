#!/usr/bin/env node
/**
 * Scan blog image files under public/uploads/blog vs DB references.
 * Default: dry-run (lists orphans only). Pass --apply to delete orphan files.
 */
const fs = require("fs");
const path = require("path");
const { PrismaClient } = require("@prisma/client");

const BLOG_PREFIX = "/uploads/blog/";
const IMG_RE = /!\[[^\]]*]\(([^)\s]+)(?:\s+"[^"]*")?\)/g;

function extractFromMarkdown(content) {
  const refs = new Set();
  let match;
  const regex = new RegExp(IMG_RE.source, "g");
  while ((match = regex.exec(content || "")) !== null) {
    const url = match[1];
    if (url.startsWith(BLOG_PREFIX) && !url.includes("..")) refs.add(url.split("?")[0].split("#")[0]);
  }
  return refs;
}

function collectRefs(posts) {
  const refs = new Set();
  for (const post of posts) {
    if (post.coverImage && post.coverImage.startsWith(BLOG_PREFIX)) {
      refs.add(post.coverImage.split("?")[0].split("#")[0]);
    }
    for (const p of extractFromMarkdown(post.content)) refs.add(p);
  }
  return refs;
}

async function main() {
  const apply = process.argv.includes("--apply");
  const prisma = new PrismaClient();
  const dir = path.join(process.cwd(), "public", "uploads", "blog");

  try {
    const posts = await prisma.blogPost.findMany({
      select: { coverImage: true, content: true }
    });
    const refs = collectRefs(posts);
    const onDisk = fs.existsSync(dir)
      ? fs
          .readdirSync(dir)
          .filter((name) => /^[a-f0-9]{20}\.webp$/.test(name))
          .map((name) => `${BLOG_PREFIX}${name}`)
      : [];
    const orphans = onDisk.filter((p) => !refs.has(p));

    console.log(`Referenced: ${refs.size}`);
    console.log(`On disk: ${onDisk.length}`);
    console.log(`Orphans: ${orphans.length}`);
    if (orphans.length) {
      console.log(orphans.join("\n"));
    }

    if (apply && orphans.length) {
      for (const publicPath of orphans) {
        const name = path.basename(publicPath);
        const full = path.join(dir, name);
        fs.unlinkSync(full);
        console.log(`Deleted ${publicPath}`);
      }
    } else if (!apply && orphans.length) {
      console.log("Dry run only. Re-run with --apply to delete orphan files.");
    }
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});