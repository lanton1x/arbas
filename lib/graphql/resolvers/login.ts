// lib/graphql/resolvers/login.ts
import { performLoginFlow } from '@/lib/auth/loginFlow';

export async function login(
  _: unknown,
  { email, password }: { email: string; password: string },
) {
  return performLoginFlow(email, password);
}
