import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  agentRules: false,
  experimental: { agentUpgrade: false },
  // Never let the browser auto-translate vetted translations (Quran Foundation request).
  async headers() {
    return [{ source: "/:path*", headers: [{ key: "Content-Language", value: "en" }] }];
  },
};

export default nextConfig;
