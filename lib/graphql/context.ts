import { verifyToken } from '@/lib/auth/token';
import { db } from '@/lib/db';
import type { Context } from '@/lib/graphql/types/contextTypes';
import { getUserById } from '@/lib/db/queries/users';
import { hydrateUserContext } from '@/lib/auth/hydration';

export async function createContext({
  request,
}: {
  request: Request;
}): Promise<Context> {
  const authHeader = request.headers.get('authorization');
  let token: string | null = null;

  if (authHeader?.startsWith('Bearer ')) {
    token = authHeader.slice('Bearer '.length);
  }

  const authPayload = token ? await verifyToken(token) : null;

  let user: Context['user'] = null;

  if (authPayload?.authState === 'AUTHENTICATED') {
    const dbUser = await getUserById(db, authPayload.sub);
    if (dbUser) {
      user = await hydrateUserContext(db, dbUser);
    }
  }

  if (process.env.NODE_ENV === 'production' && !user) {
    throw new Error('Unauthorized');
  }

  return {
    db,
    req: request,
    token,
    authPayload,
    user,
  };
}
