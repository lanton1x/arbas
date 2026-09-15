import { db } from '@/lib/db';
import { users as usersTable } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';
import type { DbUser } from '@/lib/graphql/types/userTypes';

export async function getUserById(
  database: typeof db,
  id: string,
): Promise<DbUser | null> {
  const [user] = await database
    .select()
    .from(usersTable)
    .where(eq(usersTable.id, id))
    .limit(1);

  return (user as DbUser | undefined) ?? null;
}
