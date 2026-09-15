import 'dotenv/config';
import { createDb } from '../index';
import { permissions, roles } from '../schema';
import { schema } from '../schema';
import { randomUUID } from 'crypto';

const db = createDb({ connectionString: process.env.DATABASE_URL!, schema });

async function seedPermissionsAndRoles() {
  const now = new Date();

  const permissionData = [
    {
      resource: 'users',
      action: 'create',
      scope: 'organization',
      description: 'Create users within organization',
    },
    {
      resource: 'users',
      action: 'read',
      scope: 'organization',
      description: 'View users within organization',
    },
    {
      resource: 'users',
      action: 'update',
      scope: 'organization',
      description: 'Update users within organization',
    },
    {
      resource: 'users',
      action: 'delete',
      scope: 'organization',
      description: 'Delete users within organization',
    },
    {
      resource: 'roles',
      action: 'create',
      scope: 'organization',
      description: 'Create roles within organization',
    },
    {
      resource: 'roles',
      action: 'read',
      scope: 'organization',
      description: 'View roles within organization',
    },
    {
      resource: 'roles',
      action: 'update',
      scope: 'organization',
      description: 'Update roles within organization',
    },
    {
      resource: 'roles',
      action: 'delete',
      scope: 'organization',
      description: 'Delete roles within organization',
    },
    {
      resource: 'organization',
      action: 'read',
      scope: 'own',
      description: 'View own organization details',
    },
    {
      resource: 'organization',
      action: 'update',
      scope: 'own',
      description: 'Update own organization settings',
    },
    {
      resource: 'organization',
      action: 'delete',
      scope: 'own',
      description: 'Delete own organization',
    },
    {
      resource: 'profile',
      action: 'read',
      scope: 'own',
      description: 'View own profile',
    },
    {
      resource: 'profile',
      action: 'update',
      scope: 'own',
      description: 'Update own profile',
    },
  ];

  for (const perm of permissionData) {
    const exists = await db.query.permissions.findFirst({
      where: (p, { eq, and }) =>
        and(
          eq(p.resource, perm.resource),
          eq(p.action, perm.action),
          eq(p.scope, perm.scope),
        ),
    });

    if (!exists) {
      await db.insert(permissions).values({
        id: randomUUID(),
        ...perm,
        createdAt: now,
      });
    }
  }

  const roleData = [
    {
      name: 'Admin',
      description: 'Can manage users and roles within their organization',
      organizationId: null, // role type; org-scoped instances created elsewhere
      isSystemRole: true,
    },
    {
      name: 'System Auditor',
      description: 'Can read audit logs across all organizations',
      organizationId: null, // global role
      isSystemRole: true,
    },
  ];

  for (const role of roleData) {
    const exists = await db.query.roles.findFirst({
      where: (r, { eq }) => eq(r.name, role.name),
    });

    if (!exists) {
      await db.insert(roles).values({
        id: randomUUID(),
        ...role,
        createdAt: now,
        updatedAt: now,
      });
    }
  }

  console.log('✅ Permissions and system roles seeded successfully.');
}

seedPermissionsAndRoles().catch((err) => {
  console.error('❌ Error seeding permissions and roles:', err);
  process.exit(1);
});
