import { pgTable, text, boolean, timestamp, json } from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

// Applications table
export const applications = pgTable('applications', {
  id: text('id')
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  name: text('name').notNull().unique(),
  description: text('description'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
});

// Application-Organization mapping table
export const applicationOrganizations = pgTable('application_organizations', {
  id: text('id')
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  applicationId: text('application_id')
    .notNull()
    .references(() => applications.id, { onDelete: 'cascade' }),
  organizationId: text('organization_id')
    .notNull()
    .references(() => organizations.id, { onDelete: 'cascade' }),
  createdAt: timestamp('created_at').notNull().defaultNow(),
});
// Users table
// NOTE: `isSuperAdmin` identifies users with system-wide privileges.
// SuperAdmins bypass organization membership and have access to all resources across all tenants.
// This flag is used to short-circuit RBAC checks and grant full access to global operations.
// SuperAdmin users are typically seeded during platform initialization and should be tightly controlled.
export const users = pgTable('users', {
  id: text('id')
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  email: text('email').notNull().unique(), // This is now the username/identifier
  recoveryEmail: text('recovery_email'), // Optional, for recovery
  firstName: text('first_name'),
  lastName: text('last_name'),
  passwordHash: text('password_hash').notNull(),
  isActive: boolean('is_active').notNull().default(true),
  totpSecret: text('totp_secret'),
  is2FAEnabled: boolean('is_2fa_enabled').notNull().default(false),
  isSuperAdmin: boolean('is_superadmin').notNull().default(false),
  mustChangePassword: boolean('must_change_password').notNull().default(false),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
  passwordChangedAt: timestamp('password_changed_at'), // to track password age
});

export type DbUser = typeof users.$inferSelect;

// Organizations table
export const organizations = pgTable('organizations', {
  id: text('id')
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  name: text('name').notNull(),
  domain: text('domain').unique(),
  description: text('description'),
  slug: text('slug').notNull().unique(),
  settings: json('settings').notNull().default({}),
  creatorId: text('creator_id')
    .notNull()
    .references(() => users.id),
  adminId: text('admin_id')
    .notNull()
    .references(() => users.id),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
});

// Organization members table
export const organizationMembers = pgTable('organization_members', {
  id: text('id')
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  userId: text('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  organizationId: text('organization_id')
    .notNull()
    .references(() => organizations.id, { onDelete: 'cascade' }),
  joinedAt: timestamp('joined_at').notNull().defaultNow(),
  isActive: boolean('is_active').notNull().default(true),
});

// Roles table
// NOTE: `isSystemRole` distinguishes global roles (e.g. Admin) from organization-scoped roles.
// System roles are not tied to any specific organization and MAY operate across all tenants.
// Organization-scoped roles (e.g. Editor, Viewer) must be linked to an `organizationId`, which links a role to a specific tenant, and is used to enforce role boundaries and permission scoping.
// If null, the role is considered global (e.g. SuperAdmin) and applies across all organizations.
// Combined with `isSystemRole`, it helps distinguish between tenant-bound and system-wide roles.
export const roles = pgTable('roles', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  description: text('description'),
  isSystemRole: boolean('is_system_role').notNull().default(false),
  // All roles are organization-scoped.
  // SuperAdmin is NOT stored here.
  organizationId: text('organization_id').references(() => organizations.id),

  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
});

export const globalRoleMembers = pgTable('global_role_members', {
  id: text('id')
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  userId: text('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  roleId: text('role_id')
    .notNull()
    .references(() => roles.id, { onDelete: 'cascade' }),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// Permissions table
// NOTE: `scope` defines the boundary within which a permission applies.
// Common values include 'organization', 'own', and 'project'.
// - 'organization': applies to all resources within the user's organization
// - 'own': applies only to resources owned by the user (e.g. profile)
// - 'project': applies to resources within a specific project context (if applicable)
// This field is critical for enforcing multi-tenant isolation and granular access control.
export const permissions = pgTable('permissions', {
  id: text('id')
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  resource: text('resource').notNull(), // users, projects, settings
  action: text('action').notNull(), // create, read, update, delete
  scope: text('scope').notNull(), // organization, project, own
  description: text('description'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
});

// Role permissions junction table
export const rolePermissions = pgTable('role_permissions', {
  id: text('id')
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  roleId: text('role_id')
    .notNull()
    .references(() => roles.id, { onDelete: 'cascade' }),
  permissionId: text('permission_id')
    .notNull()
    .references(() => permissions.id, { onDelete: 'cascade' }),
});

// Role members junction table
// Org-scoped role assignments only, global roles are assigned via `globalRoleMembers`
export const roleMembers = pgTable('role_members', {
  id: text('id')
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  organizationMemberId: text('organization_member_id').references(
    () => organizationMembers.id,
    { onDelete: 'cascade' },
  ),
  roleId: text('role_id')
    .notNull()
    .references(() => roles.id, { onDelete: 'cascade' }),
});

// Relations
//export const usersRelations = relations(users, ({ many, one }) => ({
export const usersRelations = relations(users, ({ many }) => ({
  // removed one var
  organizationMembers: many(organizationMembers),
  createdOrganizations: many(organizations),
}));

export const organizationsRelations = relations(
  organizations,
  ({ many, one }) => ({
    creator: one(users, {
      fields: [organizations.creatorId],
      references: [users.id],
    }),
    members: many(organizationMembers),
    roles: many(roles),
  }),
);

export const organizationMembersRelations = relations(
  organizationMembers,
  ({ one, many }) => ({
    user: one(users, {
      fields: [organizationMembers.userId],
      references: [users.id],
    }),
    organization: one(organizations, {
      fields: [organizationMembers.organizationId],
      references: [organizations.id],
    }),
    roleMembers: many(roleMembers),
  }),
);

export const rolesRelations = relations(roles, ({ one, many }) => ({
  organization: one(organizations, {
    fields: [roles.organizationId],
    references: [organizations.id],
  }),
  permissions: many(rolePermissions),
  members: many(roleMembers),
}));

export const permissionsRelations = relations(permissions, ({ many }) => ({
  roles: many(rolePermissions),
}));

export const rolePermissionsRelations = relations(
  rolePermissions,
  ({ one }) => ({
    role: one(roles, {
      fields: [rolePermissions.roleId],
      references: [roles.id],
    }),
    permission: one(permissions, {
      fields: [rolePermissions.permissionId],
      references: [permissions.id],
    }),
  }),
);

export const roleMembersRelations = relations(roleMembers, ({ one }) => ({
  organizationMember: one(organizationMembers, {
    fields: [roleMembers.organizationMemberId],
    references: [organizationMembers.id],
  }),
  role: one(roles, { fields: [roleMembers.roleId], references: [roles.id] }),
}));

export const securityEvents = pgTable('security_events', {
  id: text('id')
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  entityId: text('entity_id').notNull(), // generic ID, no FK constraint
  entityType: text('entity_type').notNull(), // 'user' | 'organization' | 'system' | 'application' | 'other'
  eventType: text('event_type').notNull(),
  timestamp: timestamp('timestamp', { withTimezone: true }).defaultNow(),
  ip: text('ip'),
  metadata: json('metadata'),
});

export const schema = {
  users,
  usersRelations,
  roles,
  rolesRelations,
  organizations,
  organizationMembers,
  organizationMembersRelations,
  roleMembers,
  rolePermissions,
  rolePermissionsRelations,
  roleMembersRelations,
  permissions,
  applications,
  applicationOrganizations,
  globalRoleMembers,
  securityEvents,
  // Add any other tables you’ve defined
};

export type DBSchema = typeof schema;
