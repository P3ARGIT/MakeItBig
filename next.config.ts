import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // Title, description, canonical and languages always in <head>. Otherwise some visitors get them at the end of the body, where a canonical does not count.
  htmlLimitedBots: /.*/,
  // English has no code in its address. People and links guess /en anyway.
  redirects: async () => [
    { source: '/en', destination: '/', permanent: true },
    { source: '/en/:path*', destination: '/:path*', permanent: true },
  ],
};

export default nextConfig;
