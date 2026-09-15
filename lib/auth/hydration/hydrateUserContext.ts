// lib/auth/hydration/hydrateUserContext.ts
import { db } from '@/lib/db';
import { buildContextUser } from './buildContextUser';

export async function hydrateUserContext(userId: string) {
  const rawUser =
    (await db.query.users.findFirst({
      where: (u, { eq }) => eq(u.id, userId),
    })) ?? null;

  if (!rawUser) return null;

  return buildContextUser(rawUser);
}
