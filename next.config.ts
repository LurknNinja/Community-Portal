import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Allow Firebase storage image domains
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "firebasestorage.googleapis.com",
      },
      {
        protocol: "https",
        hostname: "lh3.googleusercontent.com",
      },
      {
        protocol: "https",
        hostname: "*.googleusercontent.com",
      },
    ],
  },

  // Experimental features
  experimental: {
    optimizePackageImports: ["lucide-react", "firebase"],
  },

  // Enable strict mode
  reactStrictMode: true,
};

export default nextConfig;
