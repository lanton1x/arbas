import {
  users,
  organizations,
  roles,
  organizationMembers,
  roleMembers,
} from '../db/schema';
import bcrypt from 'bcryptjs';
import { eq } from 'drizzle-orm';
import jwt from 'jsonwebtoken';
import { createDb } from '../db';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { schema } from '../db/schema';
import { NextApiResponse } from 'next';

type OrganizationMembershipWithRoles = {
  organizationMembers: typeof organizationMembers.$inferSelect;
  organizations: typeof organizations.$inferSelect | null;
  roleMembers: typeof roleMembers.$inferSelect | null;
  roles: typeof roles.$inferSelect | null;
};

export type Context = {
  db: NodePgDatabase<typeof schema>;
  user: {
    id: string;
    email: string;
    isSuperAdmin: boolean;
    organizationMembers: OrganizationMembershipWithRoles[]; // Or a more specific type if you have one
    passwordChangedAt: Date | null;
  } | null;
  res?: NextApiResponse;
};

export type UserContextType = NonNullable<Context['user']>; // safe reusable user context type

// Bootstrap SuperAdmin from environment variables if not present
async function ensureSuperAdmin() {
  const connectionString = process.env.DATABASE_URL!;
  const database = createDb({ connectionString, schema });
  const superAdminEmail = process.env.SUPERADMIN_EMAIL;
  const superAdminPassword = process.env.SUPERADMIN_PASSWORD;
  if (!superAdminEmail || !superAdminPassword) return;

  // Find SuperAdmin role
  const [superAdminRole] = await database
    .select()
    .from(roles)
    .where(eq(roles.name, 'SuperAdmin'))
    .limit(1);

  if (!superAdminRole) return;

  // Find user with SuperAdmin role
  const [existingSuperAdminUser] = await database
    .select()
    .from(users)
    .where(eq(users.email, superAdminEmail))
    .limit(1);

  // Remove any other user with SuperAdmin role
  const superAdminRoleMembers = await database
    .select()
    .from(roleMembers)
    .where(eq(roleMembers.roleId, superAdminRole.id));

  for (const rm of superAdminRoleMembers) {
    if (rm.organizationMemberId) {
      const orgMemberResult = await database
        .select()
        .from(organizationMembers)
        .where(eq(organizationMembers.id, rm.organizationMemberId))
        .limit(1);
      if (orgMemberResult.length > 0) {
        const userId = orgMemberResult[0].userId;
        const userResult = await database
          .select()
          .from(users)
          .where(eq(users.id, userId))
          .limit(1);
        if (userResult.length > 0 && userResult[0].email !== superAdminEmail) {
          await database.delete(roleMembers).where(eq(roleMembers.id, rm.id));
          await database.delete(users).where(eq(users.id, userId));
        }
      }
    }
  }

  if (!existingSuperAdminUser) {
    const passwordHash = await bcrypt.hash(superAdminPassword, 12);
    //const [userResult] = await database
    await database
      .insert(users)
      .values({
        email: superAdminEmail,
        passwordHash,
        isActive: true,
      })
      .returning();
    await database.insert(roleMembers).values({
      organizationMemberId: null,
      roleId: superAdminRole.id,
    });
  }
}

export async function createContext({
  request,
  res,
}: {
  request: Request;
  res?: NextApiResponse;
}): Promise<Context> {
  const connectionString = process.env.DATABASE_URL!;
  const database = createDb({ connectionString, schema });

  await ensureSuperAdmin();

  let user = null;
  const jwtSecret = process.env.JWT_SECRET;

  if (!jwtSecret) {
    console.warn('JWT_SECRET is missing during context creation');
    return { db: database, user: null, res };
  }

  const authorization = request?.headers?.get?.('authorization');
  if (authorization) {
    try {
      const token = authorization.replace('Bearer ', '');
      if (!process.env.JWT_SECRET) {
        console.warn('JWT_SECRET is missing during context creation');
        return { db: database, user: null, res };
      }
      const decoded = jwt.verify(token, process.env.JWT_SECRET) as {
        userId: string;
      };
      const userResult = await database
        .select()
        .from(users)
        .where(eq(users.id, decoded.userId))
        .limit(1);
      if (userResult.length > 0) {
        // Get user's organization memberships with roles
        const orgMemberships = await database
          .select({
            organizationMembers: organizationMembers,
            organizations,
            roleMembers,
            roles,
          })
          .from(organizationMembers)
          .leftJoin(
            organizations,
            eq(organizationMembers.organizationId, organizations.id)
          )
          .leftJoin(
            roleMembers,
            eq(organizationMembers.id, roleMembers.organizationMemberId)
          )
          .leftJoin(roles, eq(roleMembers.roleId, roles.id))
          .where(eq(organizationMembers.userId, userResult[0].id));

        user = {
          ...userResult[0],
          organizationMembers: orgMemberships,
        };
      }
    } catch (error) {
      console.log('Invalid token, user remains null. Error:', error);
    }
  }

  return {
    user,
    db: database,
    res,
  };
}
