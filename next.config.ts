import type { NextConfig } from "next";

// GitHub Pages project sites live under /<repo>; set NEXT_PUBLIC_BASE_PATH=/atelier-gallery
// for the export that ships there. Leave unset for local dev and root hosting.
const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  devIndicators: false,
  basePath: basePath || undefined,
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
