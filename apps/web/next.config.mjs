/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  transpilePackages: [
    "@subtext/engine",
    "@subtext/retrieval",
    "@subtext/db",
    "@subtext/ai-router",
    "three"
  ]
};

export default nextConfig;
