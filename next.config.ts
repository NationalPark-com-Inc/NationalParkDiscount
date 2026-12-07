import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Same URL style as the sister sites: /parks/yellowstone/
  trailingSlash: true,
  poweredByHeader: false,
};

export default nextConfig;
