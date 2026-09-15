// lib/graphql/types/contextTypes.ts
import type { AuthTokenPayload } from './authTypes';
import type { UserContextType } from './userTypes';

export type Context = {
  db: typeof import('@/lib/db').db;
  req: Request;
  token: string | null;
  authPayload: AuthTokenPayload | null;
  user: UserContextType | null;
};
