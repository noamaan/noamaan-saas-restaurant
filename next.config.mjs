/** @type {import('next').NextConfig} */
const nextConfig = {
  async headers() {
    return [
      { source: '/sw.js', headers: [{ key: 'Service-Worker-Allowed', value: '/' }, { key: 'Cache-Control', value: 'no-cache, no-store, must-revalidate' }] },
      { source: '/manifest.webmanifest', headers: [{ key: 'Content-Type', value: 'application/manifest+json' }] },
    ];
  },
  experimental: { serverComponentsExternalPackages: ['baileys'] },
};
export default nextConfig;
