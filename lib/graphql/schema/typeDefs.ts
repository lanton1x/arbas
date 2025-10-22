export const typeDefs = /* GraphQL */ `
  type Application {
    id: ID!
    name: String!
    description: String
    organizations: [Organization!]!
    createdAt: String!
    updatedAt: String!
  }
  type User {
    id: ID!
    email: String!
    recoveryEmail: String
    firstName: String
    lastName: String
    isActive: Boolean!
    isSuperAdmin: Boolean!
    totpSecret: String
    is2FAEnabled: Boolean!
    mustChangePassword: Boolean!
    organizations: [OrganizationMember!]!
    organizationMembers: [OrganizationMembership!]!
    createdAt: String!
    updatedAt: String!
    passwordChangedAt: String
  }

  type OrganizationMembership {
    organizationMembers: [OrganizationMember!]!
    organizations: Organization
    roleMembers: RoleMember
    roles: Role
  }

  type Organization {
    id: ID!
    name: String!
    domain: String
    members: [OrganizationMember!]!
    roles: [Role!]!
    settings: OrganizationSettings!
    createdAt: String!
    updatedAt: String!
  }

  type OrganizationMember {
    id: ID!
    user: User!
    organization: Organization!
    roles: [Role!]!
    joinedAt: String!
  }

  type Role {
    id: ID!
    name: String!
    description: String
    permissions: [Permission!]!
    isSystemRole: Boolean!
    organization: Organization
    createdAt: String!
    updatedAt: String!
  }

  type Permission {
    id: ID!
    resource: String!
    action: String!
    scope: String!
    description: String
    createdAt: String!
    updatedAt: String!
  }

  type OrganizationSettings {
    id: ID!
    organization: Organization!
    allowSelfRegistration: Boolean!
    defaultRoles: [Role!]!
    sessionTimeout: Int!
    createdAt: String!
    updatedAt: String!
  }

  type AuthPayload {
    token: String!
    refreshToken: String!
    user: User!
  }

  type Query {
    getSession: AuthPayload!
    me: User
    users: [User!]!
    organizations: [Organization!]! # Get all or managed organizations
    organization(id: ID!): Organization # Get a specific organization
    roles: [Role!]!
    permissions: [Permission!]!
  }

  type SessionPayload {
    user: User!
  }

  type Mutation {
    register(email: String!, username: String!, password: String!): AuthPayload!
    login(email: String!, password: String!): AuthPayload!
    refreshToken(refreshToken: String!): AuthPayload!
    enable2FA(secret: String!, totp: String!): AuthPayload!
    verify2FA(totp: String!): AuthPayload!

    createOrganization(
      name: String!
      domain: String
      adminEmail: String!
      adminName: String!
      adminLastName: String!
    ): Organization!
    createRole(
      organizationId: ID!
      name: String!
      description: String
      permissions: [ID!]!
    ): Role!
    assignRole(
      userId: ID!
      organizationId: ID!
      roleId: ID!
    ): OrganizationMember!
    logout: Boolean!
  }
`;
