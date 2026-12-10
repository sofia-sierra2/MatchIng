import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Las postulaciones pueden traer una hoja de vida en PDF de hasta 5 MB.
  experimental: { serverActions: { bodySizeLimit: "6mb" } },
};

export default nextConfig;
