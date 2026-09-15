import { Client } from 'pg';

async function withClient<T>(fn: (client: Client) => Promise<T>): Promise<T> {
  const client = new Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();
  try {
    return await fn(client);
  } finally {
    await client.end();
  }
}

export async function createIndexes(): Promise<void> {
  await withClient(async (client) => {
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
      CREATE INDEX IF NOT EXISTS idx_users_is_superadmin ON users(is_superadmin);
      CREATE INDEX IF NOT EXISTS idx_org_admin_id ON organizations(admin_id);
      CREATE INDEX IF NOT EXISTS idx_org_slug ON organizations(slug);
      CREATE INDEX IF NOT EXISTS idx_org_members_user_org ON organization_members(user_id, organization_id);
      CREATE INDEX IF NOT EXISTS idx_org_members_active ON organization_members(is_active);
      CREATE UNIQUE INDEX IF NOT EXISTS uq_role_perm ON role_permissions(role_id, permission_id);
      CREATE UNIQUE INDEX IF NOT EXISTS uq_role_member ON role_members(organization_member_id, role_id);
    `);
    console.log('✅ Indexes created/verified');
  });
}

export async function reIndex(): Promise<void> {
  await withClient(async (client) => {
    await client.query(`
      REINDEX TABLE users;
      REINDEX TABLE organizations;
      REINDEX TABLE organization_members;
      REINDEX TABLE roles;
      REINDEX TABLE permissions;
      REINDEX TABLE role_permissions;
      REINDEX TABLE role_members;
    `);
    console.log('🔄 Reindex completed');
  });
}
