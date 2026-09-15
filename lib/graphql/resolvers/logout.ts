import type { Context } from '@/lib/graphql/types/contextTypes';
import { auditLog } from '@/lib/utils/logSecurityEvent';
import { revokeRefreshTokens } from '@/lib/auth/revokeRefreshTokens';

export const logout = async (_: unknown, __: unknown, ctx: Context) => {
  if (!ctx.authPayload?.sub) {
    throw new Error('Not authenticated');
  }

  // ✅ Revoke refresh token(s) for this user
  await revokeRefreshTokens(ctx.authPayload.sub);

  // ✅ Audit log the logout event
  await auditLog(ctx.authPayload.sub, 'user', 'logout', {
    reason: 'manual_logout',
  });

  // ✅ Return boolean for client consistency
  return true;
};
