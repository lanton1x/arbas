import { GraphQLObjectType, GraphQLBoolean, GraphQLNonNull } from 'graphql';

export const UserSessionType = new GraphQLObjectType({
  name: 'UserSession',
  fields: {
    mustChangePassword: { type: new GraphQLNonNull(GraphQLBoolean) },
    is2FAEnabled: { type: new GraphQLNonNull(GraphQLBoolean) },
  },
});
