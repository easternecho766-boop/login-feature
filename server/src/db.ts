import pg from 'pg';
import { config } from './config.js';

export const pool = new pg.Pool({ connectionString: config.databaseUrl });

export type UserRow = {
  id: number;
  username: string;
  display_name: string;
  password_hash: string;
};

export async function findUserByUsername(username: string): Promise<UserRow | null> {
  const { rows } = await pool.query<UserRow>(
    'SELECT id, username, display_name, password_hash FROM users WHERE username = $1',
    [username.toLowerCase()],
  );
  return rows[0] ?? null;
}

export async function findUserById(id: number): Promise<UserRow | null> {
  const { rows } = await pool.query<UserRow>(
    'SELECT id, username, display_name, password_hash FROM users WHERE id = $1',
    [id],
  );
  return rows[0] ?? null;
}
