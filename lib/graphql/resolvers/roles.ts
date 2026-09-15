import { Context } from '@/lib/graphql/types/contextTypes';
import { roles as rolesTable } from '../../db/schema';

export const roles = async (_: unknown, __: unknown, context: Context) => {
  return await context.db.select().from(rolesTable);
};
