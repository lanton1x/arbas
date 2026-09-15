import { showToast } from '@/lib/utils/toastHelper';
import { auditLog } from '@/lib/utils/logSecurityEvent';

/**
 * Wraps an async action with audit logging and toast feedback.
 *
 * @param actionFn - The async function to run (e.g., runCreateIndexes).
 * @param auditEvent - The event name to log (e.g., 'create_indexes').
 * @param successMessage - Message to show on success.
 * @param userId - Optional user ID for audit logging.
 */
export async function runWithAuditAndToast<T>(
  actionFn: () => Promise<T>,
  auditEvent: string,
  successMessage: string,
  userId?: string
): Promise<T | null> {
  try {
    const result = await actionFn();

    if (userId) {
      await auditLog(userId, 'system', auditEvent, {});
    }

    showToast('success', {
      title: 'Success',
      description: successMessage,
    });

    return result;
  } catch (err: unknown) {
    showToast('error', {
      title: 'Error',
      description: err instanceof Error ? err.message : 'Unexpected error',
    });
    return null;
  }
}
