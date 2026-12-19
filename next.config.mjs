/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  // Lets an open page notice that a newer version was published and reload itself.
  env: { NEXT_PUBLIC_BUILD_ID: process.env.VERCEL_GIT_COMMIT_SHA || process.env.VERCEL_DEPLOYMENT_ID || 'dev' },
};
export default nextConfig;
