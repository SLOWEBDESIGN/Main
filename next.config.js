/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  distDir: process.env.NEXT_DIST_DIR || '.next',
  swcMinify: true,
  images: {
    formats: ['image/avif', 'image/webp'],
  },
  compress: true,
  poweredByHeader: false,
  experimental: {
    outputFileTracingExcludes: { '*': ['./.demo-access/**/*', './private-demos/artifacts/**/*', './private-demos/bundles/**/*'] },
  },
  redirects: async () => [
    // A directory path without a trailing slash would load the gallery's assets from /.
    { source: '/fun-projects', destination: '/fun-projects/index.html', permanent: false },
  ],
  rewrites: async () => [
    {
      source: '/visit/:code/content/:token/:path*',
      destination: '/api/visit-content/:code/:token/:path*',
    },
    // Keep Netlify's clean URLs usable on Next's local server as well.
    { source: '/wf-privacy-3cf37a0041', destination: '/wf-privacy-3cf37a0041.html' },
    { source: '/wf-support-3cf37a0041', destination: '/wf-support-3cf37a0041.html' },
    { source: '/1LhYKNpDUb9vRK95brXe', destination: '/1LhYKNpDUb9vRK95brXe/index.html' },
  ],
  headers: async () => {
    return [
      {
        source: '/(.*)',
        headers: [
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
          {
            key: 'X-Frame-Options',
            value: 'SAMEORIGIN',
          },
          {
            key: 'X-XSS-Protection',
            value: '1; mode=block',
          },
        ],
      },
    ];
  },
};

module.exports = nextConfig;
