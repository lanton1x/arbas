const MAX_PASSWORD_AGE_DAYS = 29;

export function enforcePasswordPolicy(passwordChangedAt: Date | null): boolean {
  if (!passwordChangedAt) return true;
  const ageInDays =
    (Date.now() - passwordChangedAt.getTime()) / (1000 * 60 * 60 * 24);
  return ageInDays >= MAX_PASSWORD_AGE_DAYS;
}
