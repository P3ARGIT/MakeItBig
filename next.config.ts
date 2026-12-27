import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // English has no code in its address. People and links guess /en anyway.
  redirects: async () => [
    { source: '/en', destination: '/', permanent: true },
    { source: '/en/:path*', destination: '/:path*', permanent: true },
  ],
};

export default nextConfig;
