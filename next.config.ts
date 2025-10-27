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
  // experimental: {
  //   serverComponentsExternalPackages: ["typeorm", "better-sqlite3", "pg"],
  // },
  // webpack: (config) => {
  //   // 明确把以 LICENSE 结尾的文件当作纯文本资源
  //   config.module.rules.push({
  //     test: /LICENSE$/,
  //     type: "asset/source",
  //   });

  //   // 让 JS/TS 规则排除 LICENSE（如果你有自定义 JS/TS 规则）
  //   for (const r of config.module.rules) {
  //     if (
  //       r.test?.toString().includes("tsx") ||
  //       r.test?.toString().includes("jsx")
  //     ) {
  //       r.exclude = Array.isArray(r.exclude)
  //         ? [...r.exclude, /LICENSE$/]
  //         : /LICENSE$/;
  //     }
  //   }
  //   return config;
  // },
};

export default nextConfig;
