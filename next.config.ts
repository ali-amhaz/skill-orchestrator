import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // ponytail: standalone so Electron can ship the server without a system Node install
  output: "standalone",
};

export default nextConfig;
