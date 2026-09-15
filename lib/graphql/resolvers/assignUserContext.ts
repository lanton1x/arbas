import { Context } from '../types/contextTypes';
import {
  users as usersTable,
  roles as rolesTable,
  organizationMembers as orgMembersTable,
  roleMembers as roleMembersTable,
} from '../../db/schema';
import bcrypt from 'bcryptjs';
import { eq } from 'drizzle-orm';

export async function createUser(
  _: unknown,
  {
    email,
    firstName,
    lastName,
    password,
    organizationId,
    roleName,
  }: {
    email: string;
    firstName: string;
    lastName: string;
    password: string;
    organizationId?: string;
    roleName?: string;
  },
  context: Context
) {
  // Role enforcement logic here (e.g. only SuperAdmin can assign Admin)
  const passwordHash = await bcrypt.hash(password, 12);

  const userResult = await context.db
    .insert(usersTable)
    .values({
      email,
      firstName,
      lastName,
      passwordHash,
      isActive: true,
    })
    .returning();

  const user = userResult[0];

  if (organizationId && roleName) {
    const orgMemberResult = await context.db
      .insert(orgMembersTable)
      .values({
        userId: user.id,
        organizationId,
        isActive: true,
      })
      .returning();

    const orgMember = orgMemberResult[0];

    const roleResult = await context.db
      .select()
      .from(rolesTable)
      .where(eq(rolesTable.name, roleName))
      .limit(1);

    if (roleResult.length > 0) {
      await context.db.insert(roleMembersTable).values({
        organizationMemberId: orgMember.id,
        roleId: roleResult[0].id,
      });
    }
  }

  return user;
}
