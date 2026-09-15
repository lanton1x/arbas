// lib/graphql/types/userTypes.ts
import type {
  Organization,
  OrganizationMemberWithRoles,
} from '@/lib/graphql/types/organizationTypes';

/** Raw DB row (internal only) */
export type DbUser = {
  id: string;
  email: string;
  passwordHash: string;
  isSuperAdmin: boolean;
  is2FAEnabled: boolean;
  passwordChangedAt: Date | null;
  totpSecret: string | null;
  // other DB fields...
};

/**
 * ✅ Used in login flows and GraphQL payloads.
 * Contains only safe, frontend‑exposable fields.
 * No secrets like totpSecret or passwordHash.
 */
export type UserLoginPayload = {
  id: string;
  email: string;
  isSuperAdmin: boolean;
  is2FAEnabled: boolean;
  mustChangePassword: boolean;
  accessibleOrganizations: Organization[];
};

/**
 * ✅ Used internally in GraphQL context hydration.
 * Contains richer server‑side state, including memberships.
 * Still excludes secrets from leaking to frontend.
 */
export type UserContextType = {
  id: string;
  email: string;
  isSuperAdmin: boolean;
  passwordChangedAt: Date | null;
  is2FAEnabled: boolean;
  mustChangePassword: boolean;
  organizationMembers: OrganizationMemberWithRoles[];
  accessibleOrganizations: Organization[];
};

export type RawMembership = {
  id: string;
  userId: string;
  organizationId: string;
  joinedAt: Date;
  isActive: boolean;

  // Drizzle leftJoin -> may be null
  organization: {
    id: string;
    name: string;
    domain: string | null;
    description: string | null;
    settings: unknown;
    creatorId: string;
    createdAt: Date;
    updatedAt: Date;
  } | null;

  // Drizzle leftJoin -> may be null
  roleMembers: {
    role: {
      id: string;
      name: string;
      description: string | null;
      isSystemRole: boolean;
      createdAt: Date;
      updatedAt: Date;
    };
  } | null;
}[];
