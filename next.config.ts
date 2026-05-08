import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Keep Remotion renderer/bundler packages in Node.js (not bundled by webpack)
  serverExternalPackages: [
    "@remotion/renderer",
    "@remotion/bundler",
    "@remotion/compositor-darwin-arm64",
    "@remotion/compositor-linux-x64-gnu",
    "@remotion/compositor-win32-x64-msvc",
  ],

  // Allow images from external domains (AI-generated images, user avatars, etc.)
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "**.r2.dev" },
      { protocol: "https", hostname: "**.s3.amazonaws.com" },
      { protocol: "https", hostname: "replicate.delivery" },
      { protocol: "https", hostname: "images.unsplash.com" },
      { protocol: "https", hostname: "img.clerk.com" },
    ],
  },

  // Required for Remotion: transpile remotion packages
  transpilePackages: ["remotion", "@remotion/player"],

  // Reduce noisy warnings in dev
  logging: {
    fetches: { fullUrl: false },
  },

  experimental: {
    // Enable server actions
    serverActions: { allowedOrigins: ["localhost:8010"] },
  },
};

export default nextConfig;
