import 'dotenv/config';
import { createDb } from '..';
import { schema } from '../schema';
import { users, roles, roleMembers } from '../schema';
import { eq, and, isNull } from 'drizzle-orm';
import bcrypt from 'bcryptjs';

async function seedSuperAdmin() {
  const email = process.env.SUPERADMIN_EMAIL;
  const password = process.env.SUPERADMIN_PASSWORD;
  const connectionString = process.env.DATABASE_URL;

  if (!email || !password || !connectionString) {
    console.error(`❌ Missing required env vars:
    SUPERADMIN_EMAIL=${email}
    SUPERADMIN_PASSWORD=${password}
    DATABASE_URL=${connectionString}`);
    process.exit(1);
  }

  const db = createDb({ connectionString, schema });

  // 1. Ensure SuperAdmin role exists
  let [role] = await db
    .select()
    .from(roles)
    .where(eq(roles.name, 'SuperAdmin'))
    .limit(1);

  if (!role) {
    const [inserted] = await db
      .insert(roles)
      .values({
        name: 'SuperAdmin',
        isSystemRole: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      })
      .returning();
    role = inserted;
    console.log(`✅ Created SuperAdmin role`);
  } else {
    console.log(`ℹ️ SuperAdmin role already exists`);
  }

  // 2. Ensure SuperAdmin user exists
  let [user] = await db
    .select()
    .from(users)
    .where(eq(users.email, email))
    .limit(1);

  if (!user) {
    const passwordHash = await bcrypt.hash(password, 12);
    const [inserted] = await db
      .insert(users)
      .values({
        email,
        passwordHash,
        isSuperAdmin: true,
        isActive: true,
        mustChangePassword: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      })
      .returning();
    user = inserted;
    console.log(`✅ Created SuperAdmin user: ${email}`);
  } else {
    console.log(`ℹ️ SuperAdmin user already exists: ${email}`);
  }

  // 3. Ensure role_members link exists
  const [link] = await db
    .select()
    .from(roleMembers)
    .where(
      and(
        eq(roleMembers.roleId, role.id),
        isNull(roleMembers.organizationMemberId)
      )
    )
    .limit(1);

  if (!link) {
    await db.insert(roleMembers).values({
      roleId: role.id,
      organizationMemberId: null,
    });
    console.log(`✅ Linked SuperAdmin user to SuperAdmin role`);
  } else {
    console.log(`ℹ️ SuperAdmin user already linked to role`);
  }

  console.log('🏁 SuperAdmin seeding complete');
}

seedSuperAdmin().catch((err) => {
  console.error('❌ Error seeding SuperAdmin:', err);
  process.exit(1);
});
