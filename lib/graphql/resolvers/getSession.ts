import { db } from '@/lib/db';
import { users, organizations as orgsTable } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';
import type { Context } from '@/lib/graphql/types/contextTypes';
import type { Session } from '@/lib/graphql/types/sessionTypes';
import { auditLog } from '@/lib/utils/logSecurityEvent';

export async function getSession(
  _: unknown,
  __: unknown,
  ctx: Context
): Promise<Session> {
  if (!ctx.authPayload?.sub) {
    return {
      status: 'UNAUTHENTICATED',
      authState: 'AUTHENTICATED',
      user: null,
    };
  }

  const user = await db.query.users.findFirst({
    where: eq(users.id, ctx.authPayload.sub),
  });

  if (!user) {
    return {
      status: 'UNAUTHENTICATED',
      authState: 'AUTHENTICATED',
      user: null,
    };
  }

  // Determine accessible organizations
  let accessibleOrganizations: { id: string; name: string }[] = [];

  if (user.isSuperAdmin) {
    const allOrgs = await db.query.organizations.findMany();
    accessibleOrganizations = allOrgs.map((org) => ({
      id: org.id,
      name: org.name,
    }));
  } else {
    const adminOrgs = await db.query.organizations.findMany({
      where: eq(orgsTable.adminId, user.id),
    });
    accessibleOrganizations = adminOrgs.map((org) => ({
      id: org.id,
      name: org.name,
    }));
  }

  const authState: Session['authState'] = user.mustChangePassword
    ? 'PASSWORD_CHANGE_REQUIRED'
    : user.is2FAEnabled
      ? 'TWO_FACTOR_REQUIRED'
      : 'AUTHENTICATED';

  await auditLog(user.id, 'user', 'session_checked', { email: user.email });

  return {
    status: 'AUTHENTICATED',
    authState,
    user: {
      id: user.id,
      email: user.email,
      firstName: user.firstName ?? undefined,
      lastName: user.lastName ?? undefined,
      isSuperAdmin: user.isSuperAdmin,
      is2FAEnabled: user.is2FAEnabled,
      mustChangePassword: user.mustChangePassword,
      accessibleOrganizations,
    },
  };
}
