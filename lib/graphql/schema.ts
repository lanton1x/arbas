import { createSchema } from 'graphql-yoga';
import { resolvers } from './schema/resolvers';
import { typeDefs } from './schema/typeDefs';

export const schema = createSchema({
  typeDefs,
  resolvers,
});
