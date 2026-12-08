/** @type {import('next').NextConfig} */
const nextConfig = {
  serverExternalPackages: ['better-sqlite3', 'pg', 'openid-client'],
};

module.exports = nextConfig;
