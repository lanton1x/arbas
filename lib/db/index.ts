import { Pool } from 'pg';
import { drizzle } from 'drizzle-orm/node-postgres';
import type { DBSchema } from './schema';

export function createDb({
  connectionString,
  schema,
}: {
  connectionString: string;
  schema: DBSchema;
}) {
  const pool = new Pool({ connectionString });
  return drizzle<typeof schema>(pool, { schema });
}
