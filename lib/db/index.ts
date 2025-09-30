import { Pool } from 'pg';
import { drizzle } from 'drizzle-orm/node-postgres';
import { schema, type DBSchema } from './schema';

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

// Optional default instance for scripts or static usage
export const db = createDb({
  connectionString: process.env.DATABASE_URL!,
  schema,
});
