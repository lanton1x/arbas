function getSecret(envVar: string, name: string): Uint8Array {
  // const value = `process.env.${[envVar]}`;
  const value = process.env[envVar];

  if (!value || value.trim().length < 16) {
    // enforce minimum length to avoid trivial secrets
    throw new Error(
      `${name} is missing or too short. Check your environment configuration.`
    );
  }
  return new TextEncoder().encode(value);
}

export const fetchSecret = getSecret('JWT_SECRET', 'JWT_SECRET');
export const fetchRefreshSecret = getSecret(
  'JWT_REFRESH_SECRET',
  'JWT_REFRESH_SECRET'
);
