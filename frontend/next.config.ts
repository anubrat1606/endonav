import path from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Pin the Turbopack root to this directory — otherwise Next.js can pick up an
  // unrelated package-lock.json elsewhere in the home directory and misdetect the workspace root.
  turbopack: {
    root: path.join(__dirname),
  },
};

export default nextConfig;
