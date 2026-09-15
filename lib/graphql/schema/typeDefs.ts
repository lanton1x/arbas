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
    organizations: [Organization!]!
    organizationMembers: [OrganizationMember!]!
    createdAt: String!
    updatedAt: String!
    passwordChangedAt: String
  }

  type RoleMember {
    id: ID!
    roleId: String!
    organizationMemberId: String!
  }

  type Organization {
    id: ID!
    name: String!
    domain: String
    adminId: String! # ID of the user who is the org's admin
    members: [OrganizationMember!]!
    roles: [Role!]!
    settings: OrganizationSettings!
    createdAt: String!
    updatedAt: String!
  }

  type OrganizationMember {
    id: ID!
    user: User!
    organization: Organization
    roles: [Role!]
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

  # Unified auth payload used by all auth mutations
  type AuthPayload {
    token: String
    refreshToken: String
    user: User!
    requires2FA: Boolean!
    otpauthUri: String
    requiresPasswordChange: Boolean!
  }

  type AuthState {
    isAuthenticated: Boolean!
    mustChangePassword: Boolean!
    user: User
  }

  scalar JSON

  type Query {
    getSession: Session!
    me: User
    users: [User!]!
    user(id: ID!): User
    organizations: [Organization!]! # Get all or managed organizations
    organization(id: ID!): Organization # Get a specific organization
    roles: [Role!]!
    permissions: [Permission!]!
    authState: AuthState!
  }

  enum SessionStatus {
    AUTHENTICATED
    UNAUTHENTICATED
    EXPIRED
  }

  enum AuthStateEnum {
    AUTHENTICATED
    PASSWORD_CHANGE_REQUIRED
    TWO_FACTOR_REQUIRED
  }

  type AccessibleOrganization {
    id: ID!
    name: String!
  }

  type SessionUser {
    id: ID!
    email: String!
    fistName: String
    lastName: String
    isSuperAdmin: Boolean!
    is2FAEnabled: Boolean!
    mustChangePassword: Boolean!
    accessibleOrganizations: [AccessibleOrganization!]!
  }

  type Session {
    status: SessionStatus!
    authState: AuthStateEnum!
    user: SessionUser
  }

  # Mutations unified to AuthPayload
  type Mutation {
    register(email: String!, username: String!, password: String!): AuthPayload!
    login(email: String!, password: String!): AuthPayload!
    refreshToken(refreshToken: String!): AuthPayload!
    enable2FA(secret: String!, totp: String!): AuthPayload!
    verify2FA(totp: String!): AuthPayload!
    changePassword(
      userId: ID!
      oldPassword: String!
      newPassword: String!
    ): AuthPayload!
    logout: Boolean!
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
  }

  type SecurityEvent {
    id: ID!
    entityId: String!
    entityType: String! # 'user' |  'organization' | 'system' |  'application' | 'other'
    eventType: String!
    timestamp: String!
    ip: String
    metadata: JSON!
  }

  input SecurityEventFilterInput {
    entityId: String
    entityType: String
    eventType: String
    startDate: String
    endDate: String
  }

  input PaginationInput {
    offset: Int
    limit: Int
  }

  type SecurityEventResult {
    events: [SecurityEvent!]!
    totalCount: Int!
  }

  extend type Query {
    securityEvents(
      filter: SecurityEventFilterInput
      pagination: PaginationInput
    ): SecurityEventResult!
  }
`;
