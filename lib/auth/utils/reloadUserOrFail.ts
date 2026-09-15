// lib/auth/utils/reloadUserOrFail.ts
import { db } from '@/lib/db';
import { auditLog } from '@/lib/utils/logSecurityEvent';
import type { DbUser } from '@/lib/graphql/types/userTypes';

type ReloadUserOptions = {
  userId: string;
  action: string;
  errorMessage: string;
  audit?: boolean;
};

export async function reloadUserOrFail({
  userId,
  action,
  errorMessage,
  audit = true,
}: ReloadUserOptions): Promise<DbUser> {
  const refreshed =
    (await db.query.users.findFirst({
      where: (u, { eq }) => eq(u.id, userId),
    })) ?? null;

  if (!refreshed) {
    if (audit) {
      await auditLog('system', 'user', `${action}_failed_missing_user`, {
        userId,
      });
    }
    throw new Error(errorMessage);
  }

  if (audit) {
    await auditLog('system', 'user', `${action}_user_reloaded`, {
      userId,
    });
  }

  return refreshed;
}
