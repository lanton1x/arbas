// lib/graphql/resolvers/securityEvents.ts
import { securityEvents } from '@/lib/db/schema';
import { and, eq, gte, lte } from 'drizzle-orm';
import { Context } from '@/lib/graphql/types/contextTypes';
import { sql } from 'drizzle-orm';

type SecurityEventsArgs = {
  filter?: {
    entityId?: string;
    entityType?: string; // 'user' | 'organization' | 'system' | 'application' | 'other'
    eventType?: string;
    startDate?: string;
    endDate?: string;
  };
  pagination?: {
    offset?: number;
    limit?: number;
  };
};

export const securityEventsResolver = {
  Query: {
    async securityEvents(_: unknown, args: SecurityEventsArgs, ctx: Context) {
      const { filter = {}, pagination = {} } = args;
      const { entityId, entityType, eventType, startDate, endDate } = filter;
      const { offset = 0, limit = 20 } = pagination;

      const whereClauses = [];

      if (entityId) whereClauses.push(eq(securityEvents.entityId, entityId));
      if (entityType)
        whereClauses.push(eq(securityEvents.entityType, entityType));
      if (eventType) whereClauses.push(eq(securityEvents.eventType, eventType));
      if (startDate)
        whereClauses.push(gte(securityEvents.timestamp, new Date(startDate)));
      if (endDate)
        whereClauses.push(lte(securityEvents.timestamp, new Date(endDate)));

      const where = whereClauses.length ? and(...whereClauses) : undefined;

      const events = await ctx.db
        .select()
        .from(securityEvents)
        .where(where)
        .orderBy(securityEvents.timestamp)
        .offset(offset)
        .limit(limit);

      const [{ count }] = await ctx.db
        .select({ count: sql<number>`count(*)` })
        .from(securityEvents)
        .where(where ?? sql`TRUE`);

      return {
        events,
        totalCount: Number(count),
      };
    },
  },
};
