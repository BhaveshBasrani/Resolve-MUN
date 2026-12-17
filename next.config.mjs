/** @type {import('next').NextConfig} */
const isExport = process.env.BUILD_TARGET === 'export' || process.env.GITHUB_PAGES === 'true';

const nextConfig = {
  reactStrictMode: true,
  compress: true,
  devIndicators: false,
  output: isExport ? 'export' : undefined,
  trailingSlash: true,
  allowedDevOrigins: [
    'localhost:3000',
    '127.0.0.1:3000',
    '192.168.88.1',
    '192.168.88.2',
    '192.168.88.3',
    '192.168.88.4',
    '192.168.88.5',
    '192.168.88.6',
    '192.168.88.7',
    '192.168.88.8',
    '192.168.88.9',
    '192.168.88.10',
    '192.168.1.1',
    '192.168.0.1',
    '*.local',
  ],
  images: {
    unoptimized: true,
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'resolvemun.in',
      },
      {
        protocol: 'https',
        hostname: 'firebasestorage.googleapis.com',
      },
    ],
  },
  ...(isExport
    ? {}
    : {
        async headers() {
          return [
            {
              source: '/images/:path*',
              headers: [
                { key: 'Cache-Control', value: 'public, max-age=31536000, immutable' },
              ],
            },
            {
              source: '/cursors/:path*',
              headers: [
                { key: 'Cache-Control', value: 'public, max-age=31536000, immutable' },
              ],
            },
            {
              source: '/documents/:path*',
              headers: [
                { key: 'Cache-Control', value: 'public, max-age=604800, stale-while-revalidate=2592000' },
              ],
            },
            {
              source: '/Agenda%20Videos/:path*',
              headers: [
                { key: 'Cache-Control', value: 'public, max-age=31536000, immutable' },
              ],
            },
            {
              source: '/Agenda Videos/:path*',
              headers: [
                { key: 'Cache-Control', value: 'public, max-age=31536000, immutable' },
              ],
            },
            {
              source: '/:file*.pdf',
              headers: [
                { key: 'Cache-Control', value: 'public, max-age=604800, stale-while-revalidate=2592000' },
              ],
            },
            {
              source: '/(.*)',
              headers: [
                { key: 'X-Content-Type-Options', value: 'nosniff' },
                { key: 'X-Frame-Options', value: 'DENY' },
                { key: 'X-XSS-Protection', value: '1; mode=block' },
                { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
              ],
            },
          ];
        },
      }),
};

export default nextConfig;
