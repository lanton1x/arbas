import { clearAuthCookies } from '@/lib/auth/token';
import type { Context } from '../context';

export async function logout(_: unknown, __: unknown, context: Context) {
  if (context.res) {
    context.res.setHeader('Set-Cookie', clearAuthCookies());
  }

  return true;
}
