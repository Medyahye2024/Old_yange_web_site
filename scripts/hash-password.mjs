// Usage: node scripts/hash-password.mjs "your-password"
// Prints the value for the ADMIN_PASSWORD_HASH secret (PBKDF2-SHA256).
import { pbkdf2Sync, randomBytes } from 'node:crypto';

const password = process.argv[2];
if (!password) {
  console.error('Usage: node scripts/hash-password.mjs "your-password"');
  process.exit(1);
}
const iterations = 100000;
const salt = randomBytes(16);
const hash = pbkdf2Sync(password, salt, iterations, 32, 'sha256');
console.log(`pbkdf2_sha256$${iterations}$${salt.toString('hex')}$${hash.toString('hex')}`);
