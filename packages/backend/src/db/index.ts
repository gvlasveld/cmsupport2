import { PGlite } from '@electric-sql/pglite';
import { drizzle as drizzlePglite } from 'drizzle-orm/pglite';
import { drizzle as drizzlePostgres } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import * as schema from './schema/index.js';

function createDb() {
  const isProduction = process.env.NODE_ENV === 'production';

  if (isProduction) {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) {
      throw new Error('DATABASE_URL is required in production');
    }
    const client = postgres(connectionString);
    return drizzlePostgres(client, { schema });
  }

  const pglite = new PGlite('./pgdata');
  return drizzlePglite(pglite, { schema });
}

export const db = createDb();
export type Database = typeof db;
