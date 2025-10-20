import 'dotenv/config';
import { createDb } from '../lib/db'; // ✅ import the factory
import { schema } from '../lib/db/schema';
import { users, roles, roleMembers } from '../lib/db/schema';
import { eq } from 'drizzle-orm';
import bcrypt from 'bcryptjs';

async function seedSuperAdmin() {
  const email = process.env.SUPERADMIN_EMAIL;
  const password = process.env.SUPERADMIN_PASSWORD;

  if (!email || !password) {
    console.error('SUPERADMIN_EMAIL or SUPERADMIN_PASSWORD not set in .env');
    process.exit(1);
  }

  const passwordHash = await bcrypt.hash(password, 12);

  const connectionString = process.env.DATABASE_URL!;
  const database = createDb({ connectionString, schema });
  // Check if SuperAdmin user already exists
  const [existingUser] = await database
    .select()
    .from(users)
    .where(eq(users.email, email))
    .limit(1);

  if (!existingUser) {
    // Create SuperAdmin user
    const userResult = await database
      .insert(users)
      .values({
        email,
        passwordHash,
        isSuperAdmin: true,
        isActive: true,
      })
      .returning();

    if (userResult && userResult.length > 0) {
      const user = userResult[0];

      console.log('SuperAdmin user seeded: ', email, user.id);

      // Assign SuperAdmin role to the user
      const [superAdminRole] = await database
        .select()
        .from(roles)
        .where(eq(roles.name, 'SuperAdmin'))
        .limit(1);

      if (superAdminRole) {
        await database.insert(roleMembers).values({
          organizationMemberId: null,
          roleId: superAdminRole.id,
        });

        console.log('SuperAdmin role assigned to user:', email);
      } else {
        console.warn(
          'SuperAdmin role not found. Could not assign role to user.'
        );
      }
    } else {
      console.error('Failed to create SuperAdmin user.');
    }
  } else {
    console.log('SuperAdmin user already exists:', email);
  }
}

seedSuperAdmin().catch((err) => {
  console.error('Error seeding SuperAdmin:', err);
  process.exit(1);
});
