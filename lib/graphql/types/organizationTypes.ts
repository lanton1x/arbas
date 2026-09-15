export type Organization = {
  id: string;
  name: string;
  domain: string | null;
  description: string | null;
  settings: unknown;
  creatorId: string;
  createdAt: Date;
  updatedAt: Date;
};

export type Role = {
  id: string;
  name: string;
  description: string | null;
  isSystemRole: boolean;
  organizationId: string; // org-scoped, no SuperAdmin here
  createdAt: Date;
  updatedAt: Date;
};

export type OrganizationMemberWithRoles = {
  id: string;
  userId: string;
  organizationId: string;
  joinedAt: Date;
  isActive: boolean;
  organization: Organization; // non-null
  roles: Role[]; // org-scoped roles
};
