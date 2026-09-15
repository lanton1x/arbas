// lib/graphql/resolvers/createUser.ts
import { Context } from '../types/contextTypes';
import {
  users as usersTable,
  organizations as organizationsTable,
} from '@/lib/db/schema';
import { auditLog } from '@/lib/utils/logSecurityEvent';
import bcrypt from 'bcryptjs';
import { eq } from 'drizzle-orm';

export const createUser = async (
  _: unknown,
  {
    email,
    firstName,
    lastName,
    password,
    isSuperAdmin = false,
    isAdmin = false,
    organizationId,
  }: {
    email: string;
    firstName: string;
    lastName: string;
    password: string;
    isSuperAdmin?: boolean;
    isAdmin?: boolean;
    organizationId?: string;
  },
  ctx: Context
) => {
  if (!ctx.authPayload?.sub) {
    throw new Error('Unauthorized');
  }

  // Hydrate current user
  const [currentUser] = await ctx.db
    .select()
    .from(usersTable)
    .where(eq(usersTable.id, ctx.authPayload.sub))
    .limit(1);

  if (!currentUser) {
    throw new Error('Unauthorized');
  }

  // Authorization check
  let isAuthorized = false;

  if (currentUser.isSuperAdmin) {
    isAuthorized = true;

    // Guardrail: SuperAdmin cannot create another SuperAdmin
    if (isSuperAdmin) {
      throw new Error('SuperAdmin cannot create another SuperAdmin');
    }
  } else {
    // Check if currentUser is Admin of any org
    const orgs = await ctx.db
      .select()
      .from(organizationsTable)
      .where(eq(organizationsTable.adminId, currentUser.id));

    if (orgs.length > 0) {
      isAuthorized = true;

      // Guardrails: Org Admin cannot create Admins or SuperAdmins
      if (isAdmin || isSuperAdmin) {
        throw new Error('Org Admin cannot create Admins or SuperAdmins');
      }

      // Must specify org for new user
      if (!organizationId) {
        throw new Error(
          'OrganizationId required when Org Admin creates a user'
        );
      }

      // Verify org belongs to current Admin
      const org = orgs.find((o) => o.id === organizationId);
      if (!org) {
        throw new Error('Unauthorized: you are not admin of this organization');
      }
    }
  }

  if (!isAuthorized) {
    throw new Error(
      'Unauthorized. Only SuperAdmin or Org Admin can create users.'
    );
  }

  // Check if user already exists
  const existingUser = await ctx.db
    .select()
    .from(usersTable)
    .where(eq(usersTable.email, email))
    .limit(1);

  if (existingUser.length > 0) {
    throw new Error('User with this email already exists.');
  }

  // Hash password
  const passwordHash = await bcrypt.hash(password, 12);

  // Create user
  const userResult = await ctx.db
    .insert(usersTable)
    .values({
      email,
      firstName,
      lastName,
      passwordHash,
      isActive: true,
      isSuperAdmin,
    })
    .returning();

  const user = userResult[0];

  // Audit log
  await auditLog(currentUser.id, 'user', 'create', { email });

  return user;
};
