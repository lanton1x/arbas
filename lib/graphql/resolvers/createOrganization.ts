// lib/graphql/resolvers/createOrganization.ts
import { db } from '@/lib/db';
import { organizations, organizationMembers } from '@/lib/db/schema';
import { auditLog } from '@/lib/utils/logSecurityEvent';
import type { Context } from '@/lib/graphql/types/contextTypes';

export const createOrganizationResolver = async (
  _parent: unknown,
  args: { name: string; domain?: string; description?: string },
  ctx: Context,
) => {
  if (!ctx.user) {
    throw new Error('Not authenticated');
  }

  const { name, domain, description } = args;

  // Ensure no duplicate org name
  const existing = await db.query.organizations.findFirst({
    where: (o, { eq }) => eq(o.name, name),
  });

  if (existing) {
    throw new Error('Organization with this name already exists');
  }

  // Create organization
  const [org] = await db
    .insert(organizations)
    .values({
      name,
      domain: domain ?? null,
      description: description ?? null,
      slug: name.toLowerCase().replace(/\s+/g, '-'),
      creatorId: ctx.user.id,
      adminId: ctx.user.id,
    })
    .returning();

  // Add creator as first member
  await db.insert(organizationMembers).values({
    userId: ctx.user.id,
    organizationId: org.id,
  });

  await auditLog(ctx.user.id, 'organization', 'organization_created', {
    organizationId: org.id,
    name,
  });

  return {
    id: org.id,
    name: org.name,
    domain: org.domain,
    description: org.description,
    slug: org.slug,
  };
};
