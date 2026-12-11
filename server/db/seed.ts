// Creates the tables and the synthetic test users. Safe to run more than once.
// These are TEST accounts for staging only. Never use real user data.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import bcrypt from 'bcryptjs';
import { pool } from '../src/db.js';

export const TEST_USERS = [
  { username: 'alice_test', displayName: 'Alice Test', password: 'Sunny-Day-2026' },
  { username: 'bob.tester', displayName: 'Bob Tester', password: 'Green.Apple.77' },
  { username: 'eve', displayName: 'Eve (3-char username)', password: 'Short-Name-01' },
  { username: 'max_length_username_abcdefghij', displayName: 'Max Length (30 chars)', password: 'Long-Name-2026' },
  { username: 'special.pass_user', displayName: 'Special Password', password: 'P@ss w0rd!#$%^&*()_+ é' },
];

async function main() {
  const here = path.dirname(fileURLToPath(import.meta.url));
  await pool.query(fs.readFileSync(path.join(here, 'schema.sql'), 'utf8'));
  for (const u of TEST_USERS) {
    const hash = await bcrypt.hash(u.password, 10);
    await pool.query(
      `INSERT INTO users (username, display_name, password_hash) VALUES ($1, $2, $3)
       ON CONFLICT (username) DO UPDATE SET display_name = EXCLUDED.display_name, password_hash = EXCLUDED.password_hash`,
      [u.username.toLowerCase(), u.displayName, hash],
    );
  }
  console.log(`Database ready with ${TEST_USERS.length} test users.`);
  await pool.end();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
