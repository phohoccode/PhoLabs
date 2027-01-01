#!/usr/bin/env node
/**
 * Generate a fresh .dev.vars file for local development (never commit .dev.vars).
 * Usage: node scripts/init-dev-vars.mjs [username] [password]
 */
import { pbkdf2Sync, randomBytes } from 'node:crypto';
import fs from 'node:fs';

const username = process.argv[2] || 'admin';
const password = process.argv[3] || 'pholabs2027';

const iterations = 100000;
const salt = randomBytes(16).toString('hex');
const derived = pbkdf2Sync(password, Buffer.from(salt, 'hex'), iterations, 32, 'sha256').toString('hex');
const hash = `pbkdf2_sha256$${iterations}$${salt}$${derived}`;
const sessionSecret = randomBytes(32).toString('hex');
const ciToken = randomBytes(24).toString('hex');

const content = [
  `ADMIN_USERNAME=${username}`,
  `ADMIN_PASSWORD=`,
  `ADMIN_PASSWORD_HASH=${hash}`,
  `SESSION_SECRET=${sessionSecret}`,
  `CI_TOKEN=${ciToken}`,
  '',
].join('\n');

fs.writeFileSync('.dev.vars', content, 'utf8');
console.log(`Wrote .dev.vars for username="${username}" with PBKDF2-SHA256 hash and random secrets.`);
