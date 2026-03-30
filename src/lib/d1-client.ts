import type { D1Database, D1Result } from '@cloudflare/workers-types';

/**
 * Normalizes anonymous placeholders (?) to positional placeholders (?1, ?2, ...)
 * This prevents D1 binding errors in local development.
 */
function normalizeQuery(query: string, params: unknown[]): string {
  if (!params.length) return query;
  
  let index = 0;
  return query.replace(/\?(?!\d)/g, () => {
    index++;
    return `?${index}`;
  });
}

/**
 * Execute a SELECT query and return all results
 */
export async function executeQuery<T = unknown>(
  db: D1Database,
  query: string,
  params: unknown[] = []
): Promise<T[]> {
  const normalizedQuery = normalizeQuery(query, params);
  const stmt = db.prepare(normalizedQuery);
  
  const bound = params.length > 0 ? stmt.bind(...params) : stmt;
  const result = await bound.all<T>();
  
  return result.results || [];
}

/**
 * Execute a SELECT query and return the first result
 */
export async function executeQueryFirst<T = unknown>(
  db: D1Database,
  query: string,
  params: unknown[] = []
): Promise<T | null> {
  const results = await executeQuery<T>(db, query, params);
  return results.length > 0 ? results[0] : null;
}

/**
 * Execute an INSERT, UPDATE, or DELETE query
 */
export async function executeMutation(
  db: D1Database,
  query: string,
  params: unknown[] = []
): Promise<D1Result> {
  const normalizedQuery = normalizeQuery(query, params);
  const stmt = db.prepare(normalizedQuery);
  
  const bound = params.length > 0 ? stmt.bind(...params) : stmt;
  return await bound.run();
}

/**
 * Execute multiple queries in a batch transaction
 */
export async function executeBatch(
  db: D1Database,
  queries: Array<{ query: string; params?: unknown[] }>
): Promise<D1Result[]> {
  const statements = queries.map(({ query, params = [] }) => {
    const normalizedQuery = normalizeQuery(query, params);
    const stmt = db.prepare(normalizedQuery);
    return params.length > 0 ? stmt.bind(...params) : stmt;
  });
  
  return await db.batch(statements);
}

/**
 * Generate a unique ID for database records
 */
export function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).substring(2, 11)}`;
}

/**
 * Get the D1 database instance from the environment
 */
export function getDatabase(env: { DB: D1Database }): D1Database {
  if (!env.DB) {
    throw new Error('D1 database binding not found');
  }
  return env.DB;
}
