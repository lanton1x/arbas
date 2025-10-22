import {
  users,
  organizations,
  roles,
  permissions,
  organizationMembers,
  roleMembers,
} from '../../db/schema';
import { getSession } from '../resolvers/getSession';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import type { Context, UserContextType } from '../context';
import { eq, and, inArray, exists } from 'drizzle-orm';
import { decrypt } from '@/lib/utils/crypto';
import { authenticator } from 'otplib';

const MAX_PASSWORD_AGE_DAYS = 29;
// Helper function to check if password is expired
function isPasswordExpired(passwordChangedAt: Date | null): boolean {
  if (!passwordChangedAt) return true;
  const ageInDays =
    (Date.now() - passwordChangedAt.getTime()) / (1000 * 60 * 60 * 24);
  return ageInDays > MAX_PASSWORD_AGE_DAYS;
}

// Helper function to check if a user is an Admin of an organization
async function isAdminOfOrganization(
  userId: string,
  organizationId: string,
  db: Context['db']
): Promise<boolean> {
  // Implement your logic to check if the user is an Admin of the organization
  // This might involve querying the database to check the user's roles in the organization
  // For example:
  const roleResults = await db
    .select({
      role: roles,
    })
    .from(organizationMembers)
    .leftJoin(
      roleMembers,
      eq(organizationMembers.id, roleMembers.organizationMemberId)
    )
    .leftJoin(roles, eq(roleMembers.roleId, roles.id))
    .where(
      and(
        eq(organizationMembers.userId, userId),
        eq(organizationMembers.organizationId, organizationId)
      )
    );

  return roleResults.some(({ role }) => role?.name === 'Admin');
}

export const resolvers = {
  Query: {
    me: async (_: unknown, __: unknown, context: Context) => {
      if (!context.user) {
        throw new Error('Not authenticated');
      }
      return context.user;
    },
    getSession,
    users: async (_: unknown, __: unknown, context: Context) => {
      return await context.db.select().from(users);
    },
    organizations: async (_: unknown, __: unknown, context: Context) => {
      console.log('Context: ', context);
      const userId = context.user?.id;
      // Check if the user is authenticated
      if (!userId) {
        throw new Error('Not authenticated');
      }
      // SuperAdmin: Fetch all organizations
      if (context.user?.isSuperAdmin) {
        return context.db.select().from(organizations);
      }
      // Admin: Fetch organizations managed by the user
      // Fetch organizationMembers where the user is an Admin
      const organizationMemberships = await context.db
        .select({ organizationId: organizationMembers.organizationId })
        .from(organizationMembers)
        .where(
          and(
            eq(organizationMembers.userId, userId),
            // Check if the user has the 'Admin' role in the organization
            exists(
              context.db
                .select()
                .from(roles)
                .where(
                  and(
                    eq(
                      roles.organizationId,
                      organizationMembers.organizationId
                    ),
                    eq(roles.name, 'Admin')
                  )
                )
            )
          )
        );
      // Extract organization IDs
      const organizationIds = organizationMemberships.map(
        (member) => member.organizationId
      );
      // Fetch the organizations based on the IDs
      if (organizationIds.length === 0) {
        return []; // Return an empty array if the user is not an Admin of any organization
      }
      return context.db
        .select()
        .from(organizations)
        .where(inArray(organizations.id, organizationIds));
    },
    organization: async (
      _: unknown,
      { id }: { id: string },
      context: Context
    ) => {
      // Check if the user is a SuperAdmin or an Admin of the organization
      if (
        !context.user?.isSuperAdmin &&
        !(
          context.user?.id &&
          isAdminOfOrganization(context.user.id, id, context.db)
        )
      ) {
        throw new Error('Unauthorized');
      }
      // Fetch the organization from the database
      const [organization] = await context.db
        .select()
        .from(organizations)
        .where(eq(organizations.id, id));
      return organization;
    },
    roles: async (_: unknown, __: unknown, context: Context) => {
      return await context.db.select().from(roles);
    },
    permissions: async (_: unknown, __: unknown, context: Context) => {
      try {
        console.log('Attempting to fetch permissions from database');
        const result = await context.db.select().from(permissions);
        console.log(
          'Successfully fetched permissions:',
          result.length,
          'records'
        );
        return result;
      } catch (error) {
        console.error('Error fetching permissions:', error);
        throw new Error(
          `Failed to fetch permissions: ${
            error instanceof Error ? error.message : 'Unknown error'
          }`
        );
      }
    },
  },
  User: {
    organizations: (user: UserContextType) => user.organizationMembers || [],
  },
  Mutation: {
    register: async (
      _: unknown,
      { email, password }: { email: string; password: string },
      context: Context
    ) => {
      const hashedPassword = await bcrypt.hash(password, 12);
      const userResult = await context.db
        .insert(users)
        .values({
          email,
          passwordHash: hashedPassword,
        })
        .returning();
      const user = userResult[0];
      const token = jwt.sign({ userId: user.id }, process.env.JWT_SECRET!, {
        expiresIn: '15m',
      });
      const refreshToken = jwt.sign(
        { userId: user.id },
        process.env.JWT_REFRESH_SECRET!,
        { expiresIn: '7d' }
      );

      // Set cookies
      if (context.res) {
        context.res.setHeader('Set-Cookie', [
          `token=${token}; HttpOnly; Secure; SameSite=Strict; Path=/`,
          `refreshToken=${refreshToken}; HttpOnly; Secure; SameSite=Strict; Path=/`,
        ]);
      }

      return { token, refreshToken, user };
    },
    login: async (
      _: unknown,
      { email, password }: { email: string; password: string },
      context: Context
    ) => {
      // Example user lookup in login mutation (replace all username references with email)
      const userResult = await context.db
        .select()
        .from(users)
        .where(eq(users.email, email))
        .limit(1);

      if (userResult.length === 0) {
        throw new Error('Invalid credentials');
      }
      const user = userResult[0];
      const valid = await bcrypt.compare(password, user.passwordHash);
      if (!valid) {
        throw new Error('Invalid credentials');
      }
      const token = jwt.sign({ userId: user.id }, process.env.JWT_SECRET!, {
        expiresIn: '15m',
      });
      const refreshToken = jwt.sign(
        { userId: user.id },
        process.env.JWT_REFRESH_SECRET!,
        { expiresIn: '7d' }
      );

      if (context.res) {
        context.res.setHeader('Set-Cookie', [
          `token=${token}; HttpOnly; Secure; SameSite=Strict; Path=/`,
          `refreshToken=${refreshToken}; HttpOnly; Secure; SameSite=Strict; Path=/`,
        ]);
      }

      return {
        token,
        refreshToken,
        user: {
          email: user.email,
          isSuperAdmin: user.isSuperAdmin,
          is2FAEnabled: user.is2FAEnabled,
          mustChangePassword: isPasswordExpired(user.passwordChangedAt),
        },
      };
    },
    enable2FA: async (
      _: unknown,
      { secret, totp }: { secret: string; totp: string },
      context: Context
    ) => {
      const userId = context.user?.id;
      if (!userId) throw new Error('Not authenticated');

      // Fetch user from database to get totpSecret
      const [user] = await context.db
        .select()
        .from(users)
        .where(eq(users.id, userId))
        .limit(1);

      if (!user) throw new Error('User not found');

      // Log the secret being passed to the mutation
      console.log('Secret being passed to enable2FA mutation:', secret);

      // Verify TOTP code
      const isValid = authenticator.verify({
        token: totp,
        secret: secret,
      });
      if (!isValid) throw new Error('Invalid TOTP code');
      // Update user
      await context.db
        .update(users)
        .set({ totpSecret: secret, is2FAEnabled: true })
        .where(eq(users.id, userId))
        .returning();

      const [updatedUser] = await context.db
        .select()
        .from(users)
        .where(eq(users.id, userId));

      console.log('updatedUser', updatedUser);
      // Issue new token
      const token = jwt.sign({ userId }, process.env.JWT_SECRET!, {
        expiresIn: '15m',
      });
      return { token, refreshToken: '', user: { id: userId } };
    },
    verify2FA: async (
      _: unknown,
      { totp }: { totp: string },
      context: Context
    ) => {
      const userId = context.user?.id;
      if (!userId) throw new Error('Not authenticated');
      const [user] = await context.db
        .select()
        .from(users)
        .where(eq(users.id, userId))
        .limit(1);
      if (!user || !user.totpSecret) throw new Error('2FA not set up');

      const decryptedSecret = decrypt(user.totpSecret);

      const isValid = authenticator.verify({
        token: totp,
        secret: decryptedSecret,
      });
      if (!isValid) throw new Error('Invalid TOTP code');
      const token = jwt.sign({ userId }, process.env.JWT_SECRET!, {
        expiresIn: '15m',
      });
      return { token, refreshToken: '', user };
    },
    createOrganization: async (
      _: unknown,
      {
        name,
        domain,
        adminEmail,
        adminName,
        adminLastName,
      }: {
        name: string;
        domain?: string;
        adminEmail: string;
        adminName: string;
        adminLastName: string;
      },
      context: Context
    ) => {
      if (!context.user?.isSuperAdmin) {
        throw new Error(
          'Unauthorized. Only SuperAdmin can create organizations!'
        );
      }
      // Create organization
      const orgResult = await context.db
        .insert(organizations)
        .values({
          name,
          domain,
          creatorId: context.user.id,
          settings: {},
        })
        .returning();
      const organization = orgResult[0];
      // Require Admin user creation
      // You may want to accept adminUser input in mutation args, but for now, create a default admin
      //const bcrypt = require('bcryptjs');
      const adminPassword = 'admin123'; // TODO: Admins must
      const passwordHash = await bcrypt.hash(adminPassword, 12);
      const adminEmailFinal =
        adminEmail || `admin@${organization.domain || organization.name}.com`;
      const adminUserResult = await context.db
        .insert(users)
        .values({
          email: adminEmailFinal,
          firstName: adminName,
          lastName: adminLastName,
          passwordHash,
          isActive: true,
        })
        .returning();
      const adminUser = adminUserResult[0];

      // Create organization membership for admin
      const orgMemberResult = await context.db
        .insert(organizationMembers)
        .values({
          userId: adminUser.id,
          organizationId: organization.id,
          isActive: true,
        })
        .returning();
      const orgMember = orgMemberResult[0];

      // Assign Admin role
      const adminRoleResult = await context.db
        .select()
        .from(roles)
        .where(eq(roles.name, 'Admin'))
        .limit(1);
      if (adminRoleResult.length > 0) {
        await context.db.insert(roleMembers).values({
          organizationMemberId: orgMember.id,
          roleId: adminRoleResult[0].id,
        });
      }

      return organization;
    },
    logout: async (_: unknown, __: unknown, context: Context) => {
      if (context.res) {
        context.res.setHeader('Set-Cookie', [
          `token=; HttpOnly; Secure; SameSite=Strict; Path=/; Expires=Thu, 01 Jan 1970 00:00:00 GMT`,
          `refreshToken=; HttpOnly; Secure; SameSite=Strict; Path=/; Expires=Thu, 01 Jan 1970 00:00:00 GMT`,
        ]);
      }

      return true;
    },
  },
};
