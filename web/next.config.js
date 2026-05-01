/** @type {import('next').NextConfig} */
const BACKEND_URL_DEFAULT = 'http://localhost:3001'; // matches backend default PORT

const nextConfig = {
  reactStrictMode: true,
  // Enable standalone output for Docker builds
  output: process.env.DOCKER_BUILD === 'true' ? 'standalone' : undefined,
  async rewrites() {
    // Server-side proxy: forwards /api/* requests to the backend API.
    // BACKEND_URL should point to the API server (internal Docker name in production).
    return [
      {
        source: '/api/:path*',
        destination: `${process.env.BACKEND_URL || BACKEND_URL_DEFAULT}/api/:path*`,
      },
    ];
  },
};

module.exports = nextConfig;
