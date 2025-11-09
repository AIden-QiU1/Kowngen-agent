import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  output: "standalone",
  reactStrictMode: false,
  eslint: {
    ignoreDuringBuilds: true,
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "**.convex.cloud",
      },
      {
        protocol: "https",
        hostname: "**.aliyuncs.com",
      },
      {
        protocol: "https",
        hostname: "**",
      },
      {
        protocol: "http",
        hostname: "**",
      },
    ],
  },
  serverExternalPackages: ["typeorm", "better-sqlite3", "pg"],
  webpack: (config, { isServer }) => {
    if (isServer) {
      // 防止 TypeORM 驱动在打包时被错误处理
      // 参考: https://github.com/typeorm/typeorm/issues/9873
      config.externals = config.externals || [];
      config.externals.push({
        "better-sqlite3": "commonjs better-sqlite3",
        "pg": "commonjs pg",
        "pg-native": "commonjs pg-native",
      });
    }
    return config;
  },
};

export default nextConfig;
