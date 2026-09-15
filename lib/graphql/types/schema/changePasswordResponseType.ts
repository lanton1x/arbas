import { GraphQLNonNull, GraphQLObjectType, GraphQLString } from 'graphql';
import { UserSessionType } from '@/lib/graphql/types/schema/userSessionType';

export const ChangePasswordResponseType = new GraphQLObjectType({
  name: 'ChangePasswordResponse',
  fields: {
    token: { type: new GraphQLNonNull(GraphQLString) },
    refreshToken: { type: new GraphQLNonNull(GraphQLString) },
    user: { type: UserSessionType },
  },
});
