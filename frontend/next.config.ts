import type { NextConfig } from "next";

// Derive basePath/assetPrefix from environment (populated by GitHub Actions).
// For username.github.io repos, NEXT_PUBLIC_BASE_PATH will be empty.
const computedBasePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
const normalizedBasePath = computedBasePath && computedBasePath !== "/" ? computedBasePath : "";

const nextConfig: NextConfig = {
  output: 'export',
  images: { unoptimized: true },
  trailingSlash: true,
  reactStrictMode: true,
  // Use undefined when basePath is empty to keep Next defaults
  basePath: normalizedBasePath || undefined,
  assetPrefix: normalizedBasePath ? `${normalizedBasePath}/` : undefined,
  headers() {
    return Promise.resolve([
      {
        source: '/:path*',
        headers: [
          { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
          { key: 'Cross-Origin-Embedder-Policy', value: 'require-corp' },
        ],
      },
      {
        source: '/:path*.wasm',
        headers: [
          { key: 'Content-Type', value: 'application/wasm' },
          { key: 'Cross-Origin-Embedder-Policy', value: 'require-corp' },
        ],
      },
    ]);
  }
};

export default nextConfig;

