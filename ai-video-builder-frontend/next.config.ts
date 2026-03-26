import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // Prevent Turbopack from trying to bundle these Node.js-only packages
  serverExternalPackages: [
    'firebase-admin',
    '@google-cloud/tasks',
    '@google-cloud/firestore',
    '@google-cloud/storage',
    '@grpc/grpc-js',
    'google-gax',
  ],
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'firebasestorage.googleapis.com',
      },
      {
        protocol: 'https',
        hostname: 'storage.googleapis.com',
      },
    ],
  },
};

export default nextConfig;
