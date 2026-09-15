import GraphQLJSON from 'graphql-type-json';
import * as me from '../resolvers/me';
import * as organization from '../resolvers/organization';
import * as changePassword from '../resolvers/changePassword';
import * as logout from '../resolvers/logout';
import * as users from '../resolvers/users';
import * as getSession from '../resolvers/getSession';
import * as roles from '../resolvers/roles';
import * as register from '../resolvers/register';
import * as login from '../resolvers/login';
import * as enable2FA from '../resolvers/enable2FA';
import * as verify2FA from '../resolvers/verify2FA';
import * as refreshToken from '../resolvers/refreshToken';
import * as createOrganization from '../resolvers/createOrganization';
import * as user from '../resolvers/user';

export const resolvers = {
  JSON: GraphQLJSON,
  Query: {
    ...me,
    ...getSession,
    ...users,
    ...organization,
    ...roles,
    // Protected query: user lookup with SuperAdmin and Org Admin access control
    user: user.user,
  },
  Mutation: {
    ...register,
    ...login,
    ...enable2FA,
    ...verify2FA,
    ...refreshToken,
    ...createOrganization,
    ...logout,
    ...changePassword,
  },
};
