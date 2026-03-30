import 'server-only';
import { D1Database } from '@cloudflare/workers-types';
import {
  executeQuery,
  executeQueryFirst,
  executeMutation,
  generateId,
} from '@/lib/d1-client';

export interface User {
  id: string;
  email: string;
  password_hash: string;
  first_name: string;
  last_name: string;
  created_at: number;
}

export interface CreateUserInput {
  email: string;
  passwordHash: string;
  firstName: string;
  lastName: string;
}

/**
 * Create a new user in the database
 */
export async function createUser(
  db: D1Database,
  input: CreateUserInput
): Promise<User> {
  const id = generateId();
  const createdAt = Date.now();
  
  const query = `
    INSERT INTO users (id, email, password_hash, first_name, last_name, created_at)
    VALUES (?, ?, ?, ?, ?, ?)
  `;
  
  await executeMutation(db, query, [
    id,
    input.email,
    input.passwordHash,
    input.firstName,
    input.lastName,
    createdAt,
  ]);
  
  return {
    id,
    email: input.email,
    password_hash: input.passwordHash,
    first_name: input.firstName,
    last_name: input.lastName,
    created_at: createdAt,
  };
}

/**
 * Get a user by email
 */
export async function getUserByEmail(
  db: D1Database,
  email: string
): Promise<User | null> {
  const query = `
    SELECT id, email, password_hash, first_name, last_name, created_at
    FROM users
    WHERE email = ?
  `;
  
  return await executeQueryFirst<User>(db, query, [email]);
}

/**
 * Get a user by ID
 */
export async function getUserById(
  db: D1Database,
  id: string
): Promise<User | null> {
  const query = `
    SELECT id, email, password_hash, first_name, last_name, created_at
    FROM users
    WHERE id = ?
  `;
  
  return await executeQueryFirst<User>(db, query, [id]);
}
