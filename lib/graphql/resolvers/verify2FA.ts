import { eq } from 'drizzle-orm';
import {
  users as usersTable,
  organizations as organizationsTable,
  organizationMembers as orgMembersTable,
} from '@/lib/db/schema';
import { db } from '@/lib/db';
import { decrypt } from '@/lib/utils/crypto';
import { generateToken } from '@/lib/auth/token';
import type { Context } from '@/lib/graphql/types/contextTypes';
import { authenticator } from 'otplib';
import { enforcePasswordPolicy } from '@/lib/auth/enforcePasswordPolicy';
import type { OrganizationMemberWithRoles } from '@/lib/graphql/types/organizationTypes';

export async function verify2FA(
  _: unknown,
  { totp }: { totp: string },
  ctx: Context
) {
  if (!ctx.authPayload?.sub) throw new Error('Not authenticated');

  const [user] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.id, ctx.authPayload.sub));
  if (!user || !user.totpSecret) throw new Error('2FA not set up');

  const decryptedSecret = decrypt(user.totpSecret);
  const isValid = authenticator.verify({
    token: totp,
    secret: decryptedSecret,
  });
  if (!isValid) throw new Error('Invalid TOTP code');

  const rawMemberships = await db.query.organizationMembers.findMany({
    where: eq(orgMembersTable.userId, user.id),
    with: {
      organization: true,
      roleMembers: { with: { role: true } },
    },
  });

  const organizationMembers: OrganizationMemberWithRoles[] = rawMemberships.map(
    (member) => ({
      id: member.id,
      userId: member.userId,
      organizationId: member.organizationId,
      joinedAt: member.joinedAt,
      isActive: member.isActive,
      organization: member.organization,
      roles: member.roleMembers.map((rm) => rm.role),
    })
  );

  let accessibleOrganizations = [];
  if (user.isSuperAdmin) {
    accessibleOrganizations = await db.select().from(organizationsTable);
  } else {
    accessibleOrganizations = await db
      .select()
      .from(organizationsTable)
      .where(eq(organizationsTable.adminId, user.id));
  }

  const enrichedUser = {
    id: user.id,
    email: user.email,
    isSuperAdmin: user.isSuperAdmin,
    is2FAEnabled: user.is2FAEnabled,
    mustChangePassword: enforcePasswordPolicy(user.passwordChangedAt),
    organizationMembers,
    accessibleOrganizations,
  };

  // Issue fresh tokens after successful 2FA
  const token = await generateToken({
    sub: user.id,
    email: user.email,
    authState: 'AUTHENTICATED', // transition from LOGIN_PENDING → AUTHENTICATED
    isSuperAdmin: user.isSuperAdmin, // embed claim
    durationSeconds: 3600,
    type: 'ACCESS',
    ver: 1,
  });

  const refreshToken = await generateToken({
    sub: user.id,
    email: user.email,
    authState: 'AUTHENTICATED',
    isSuperAdmin: user.isSuperAdmin,
    durationSeconds: 60 * 60 * 24 * 7,
    type: 'REFRESH',
    ver: 1,
  });

  return {
    token,
    refreshToken,
    user: enrichedUser,
    requires2FA: false, // ✅ 2FA satisfied
    requiresPasswordChange: enrichedUser.mustChangePassword,
    otpauthUri: null,
  };
}
