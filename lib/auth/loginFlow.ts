// lib/auth/loginFlow.ts
import { db } from '@/lib/db';
import { validateCredentials } from '@/lib/auth/validateCredentials';
import { auditLog } from '@/lib/utils/logSecurityEvent';
import { reconcileSuperAdminFromEnv } from '@/lib/auth/reconcileSuperAdmin';
import { issueAccessToken, issueRefreshToken } from '@/lib/auth/tokens';
import { buildContextUser } from '@/lib/auth/hydration/buildContextUser';
import { isQualifiedUserForConsole } from '@/lib/auth/helpers';
import { reloadUserOrFail } from '@/lib/auth/utils/reloadUserOrFail';
import type { AuthResolverResponse } from '@/lib/graphql/types/authTypes';
import type { DbUser } from '@/lib/graphql/types/userTypes';

export async function performLoginFlow(
  email: string,
  password: string,
): Promise<AuthResolverResponse> {
  const envEmail = process.env.SUPERADMIN_EMAIL!;
  const envPassword = process.env.SUPERADMIN_PASSWORD!;

  // 1) Validate credentials
  let { isValid, user: rawUser } = await validateCredentials(email, password);

  const loginIsEnvSuperAdmin = email === envEmail;

  // ─────────────────────────────────────────────
  // Scenario A0 — Bootstrap env SuperAdmin user
  // ─────────────────────────────────────────────
  if (!isValid || !rawUser) {
    if (loginIsEnvSuperAdmin && password === envPassword) {
      await reconcileSuperAdminFromEnv();
      await auditLog('system', 'user', 'superadmin_bootstrap_created', {
        email,
      });

      rawUser =
        (await db.query.users.findFirst({
          where: (u, { eq }) => eq(u.email, envEmail),
        })) ?? null;

      if (!rawUser) {
        throw new Error(
          'SuperAdmin bootstrap failed: env user not found after reconciliation',
        );
      }

      isValid = true;
    } else {
      await auditLog(email, 'user', 'login_failed', {});
      throw new Error('Invalid credentials');
    }
  }

  let userRow: DbUser = rawUser as DbUser;

  const dbIsSuperAdmin = userRow.isSuperAdmin;
  const dbIsEnvSuperAdmin = userRow.email === envEmail;

  // ─────────────────────────────────────────────
  // Scenario A — Promotion
  // ─────────────────────────────────────────────
  if (loginIsEnvSuperAdmin && !dbIsSuperAdmin) {
    await reconcileSuperAdminFromEnv();
    await auditLog('system', 'user', 'superadmin_promoted_from_env_login', {
      email,
    });

    userRow = await reloadUserOrFail({
      userId: userRow.id,
      action: 'superadmin_promotion',
      errorMessage: 'User disappeared after SuperAdmin promotion',
    });
  }

  // ─────────────────────────────────────────────
  // Scenario B — Demotion
  // ─────────────────────────────────────────────
  else if (dbIsSuperAdmin && !dbIsEnvSuperAdmin) {
    await reconcileSuperAdminFromEnv();
    await auditLog('system', 'user', 'superadmin_demoted_due_to_env_mismatch', {
      loginEmail: email,
      dbEmail: userRow.email,
      envEmail,
    });

    userRow = await reloadUserOrFail({
      userId: userRow.id,
      action: 'superadmin_demotion',
      errorMessage: 'User disappeared after SuperAdmin demotion',
    });
  }

  // 3) Hydrate full context user
  const contextUser = await buildContextUser(userRow);

  // 4) Qualification check
  const qualified = await isQualifiedUserForConsole(contextUser);

  if (!qualified) {
    await auditLog(userRow.id, 'user', 'login_restricted', {
      reason: 'not_qualified_for_console',
    });
    throw new Error('Access denied: not authorized for this console');
  }

  // 5) Token issuance
  const authState = contextUser.mustChangePassword
    ? 'PASSWORD_CHANGE_REQUIRED'
    : contextUser.is2FAEnabled
      ? 'TWO_FACTOR_REQUIRED'
      : 'AUTHENTICATED';

  const token = await issueAccessToken({
    sub: userRow.id,
    email: userRow.email,
    authState,
    isSuperAdmin: contextUser.isSuperAdmin,
  });

  const refreshToken = await issueRefreshToken({
    sub: userRow.id,
    email: userRow.email,
    authState,
    isSuperAdmin: contextUser.isSuperAdmin,
  });

  // 6) Final payload
  return {
    token,
    refreshToken,
    user: contextUser,
    requires2FA: contextUser.is2FAEnabled,
    requiresPasswordChange: contextUser.mustChangePassword,
    otpauthUri: null,
  };
}
