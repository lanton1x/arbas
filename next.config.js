/** @type {import('next').NextConfig} */
console.log('Next.js config loaded with output:', process.env.NODE_ENV);
const nextConfig = {
  output: 'standalone',
  serverExternalPackages: ['bcryptjs'],
  env: {
    DATABASE_URL: process.env.DATABASE_URL,
    REDIS_URL: process.env.REDIS_URL,
    JWT_SECRET: process.env.JWT_SECRET,
    JWT_REFRESH_SECRET: process.env.JWT_REFRESH_SECRET,
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    unoptimized: true,
  },
};

module.exports = nextConfig;
