import { networkInterfaces } from "node:os";
import type { NextConfig } from "next";

const localLanOrigins = Object.values(networkInterfaces())
  .flat()
  .filter((iface): iface is NonNullable<typeof iface> =>
    Boolean(iface && iface.family === "IPv4" && !iface.internal)
  )
  .map((iface) => iface.address);

const nextConfig: NextConfig = {
  allowedDevOrigins: Array.from(new Set(["192.168.1.49", ...localLanOrigins])),
  experimental: {
    agentFeedback: true,
  },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
