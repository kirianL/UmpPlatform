import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  allowedDevOrigins: ["192.168.50.203", "localhost:3000"],
  experimental: {
    viewTransition: true,
    optimizePackageImports: [
      "@phosphor-icons/react",
      "motion",
      "@base-ui/react",
      "@visx/shape",
      "@visx/scale",
      "@visx/curve",
      "@visx/grid",
      "@visx/event",
      "@visx/responsive",
    ],
  },
};

export default nextConfig;
