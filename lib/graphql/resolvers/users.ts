import { Context } from '../types/contextTypes';
import { users as usersTable } from '../../db/schema';

export const users = async (_: unknown, __: unknown, context: Context) => {
  return await context.db.select().from(usersTable);
};
