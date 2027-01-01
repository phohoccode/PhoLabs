#!/usr/bin/env node
/**
 * Generate a PBKDF2-SHA256 hash compatible with ADMIN_PASSWORD_HASH.
 * Usage: node scripts/hash-password.mjs "your-strong-password"
 */
import { pbkdf2Sync, randomBytes } from 'node:crypto';

const password = process.argv[2];
if (!password) {
  console.error('Usage: node scripts/hash-password.mjs "<password>"');
  process.exit(1);
}

const iterations = 100000;
const salt = randomBytes(16).toString('hex');
const derived = pbkdf2Sync(password, Buffer.from(salt, 'hex'), iterations, 32, 'sha256').toString('hex');
console.log(`pbkdf2_sha256$${iterations}$${salt}$${derived}`);
