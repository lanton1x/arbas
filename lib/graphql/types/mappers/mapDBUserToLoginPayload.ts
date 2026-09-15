import type { DbUser, UserLoginPayload } from '../userTypes';
import type { Organization } from '../organizationTypes';
/**
 * Maps a raw DbUser (with secrets) into a safe UserLoginPayload
 * for client-facing GraphQL responses.
 */
export function mapDbUserToLoginPayload(
  user: DbUser,
  mustChangePassword: boolean,
  is2FAEnabled: boolean,
  accessibleOrganizations: Organization[] = []
): UserLoginPayload {
  return {
    id: user.id,
    email: user.email,
    isSuperAdmin: user.isSuperAdmin,
    is2FAEnabled,
    mustChangePassword,
    accessibleOrganizations,
  };
}
