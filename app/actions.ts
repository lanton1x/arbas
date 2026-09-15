'use server';

import { getAuthPayload } from '@/lib/auth/helpers';
import { createIndexes, reIndex } from '@/lib/db/indexTasks';
import { cookies } from 'next/headers';
import { auditLog } from '@/lib/utils/logSecurityEvent';
import { request, gql } from 'graphql-request';

async function getAuthHelper() {
  const token = (await cookies()).get('token')?.value ?? null;
  return await getAuthPayload(token);
}

export async function runCreateIndexes() {
  const auth = await getAuthHelper();
  if (!auth?.authState || !auth?.sub || !auth.isSuperAdmin) {
    throw new Error('Unauthorized');
  }
  await createIndexes();
  await auditLog(auth.sub, 'system', 'create_indexes', {});
  return { success: true, message: 'Indexes created successfully' };
}

export async function runReIndex() {
  const auth = await getAuthHelper();
  if (!auth?.authState || !auth?.sub || !auth.isSuperAdmin) {
    throw new Error('Unauthorized');
  }
  await reIndex();
  await auditLog(auth.sub, 'system', 'reindex_tables', {});
  return { success: true, message: 'Reindex completed successfully' };
}

export async function getRecentAuditEvents(limit = 10) {
  const auth = await getAuthHelper();
  if (!auth?.authState || !auth?.sub || !auth.isSuperAdmin) {
    throw new Error('Unauthorized');
  }

  const graphqlHost =
    process.env.NEXT_PUBLIC_GRAPHQL_HOST || 'http://localhost:3000';
  const endpoint = `${graphqlHost}/api/graphql`;

  const SECURITY_EVENTS_QUERY = gql`
    query SecurityEvents($pagination: PaginationInput) {
      securityEvents(pagination: $pagination) {
        events {
          id
          entityId
          entityType
          eventType
          timestamp
        }
      }
    }
  `;

  try {
    const data = await request(endpoint, SECURITY_EVENTS_QUERY, {
      pagination: { offset: 0, limit },
    });
    return data.securityEvents.events;
  } catch (err) {
    console.error('Error fetching recent audit events:', err);
    return [];
  }
}
