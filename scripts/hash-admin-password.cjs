#!/usr/bin/env node
/**
 * Print a bcrypt hash for ADMIN_PASSWORD_HASH.
 * Usage: node scripts/hash-admin-password.cjs 'your-secure-password'
 */
const { hash } = require("bcryptjs");

const password = process.argv[2];
if (!password) {
  console.error("Usage: node scripts/hash-admin-password.cjs 'your-secure-password'");
  process.exit(1);
}

const rounds = 12;
hash(password, rounds).then((digest) => {
  console.log(digest);
});