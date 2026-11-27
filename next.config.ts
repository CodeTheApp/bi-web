import type { NextConfig } from "next";

// Imagens do S3/CloudFront (ex.: https://dxxxx.cloudfront.net)
const mediaHost = process.env.NEXT_PUBLIC_MEDIA_BASE_URL
  ? new URL(process.env.NEXT_PUBLIC_MEDIA_BASE_URL).hostname
  : undefined;
const turbopackDiskCache = process.env.TURBOPACK_DISK_CACHE !== "0";

const nextConfig: NextConfig = {
  // Modelo de cache "clássico" (unstable_cache + revalidateTag), mais previsível no AWS Amplify.
  // Para migrar para Cache Components no futuro: node_modules/next/dist/docs/01-app/02-guides/migrating-to-cache-components.md
  cacheComponents: false,
  // a importação da planilha de produtos passa pelo painel (Server Action)
  experimental: {
    serverActions: { bodySizeLimit: "4mb" },
    turbopackFileSystemCacheForDev: turbopackDiskCache,
    turbopackFileSystemCacheForBuild: turbopackDiskCache,
  },
  images: {
    formats: ["image/avif", "image/webp"],
    remotePatterns: mediaHost ? [{ protocol: "https", hostname: mediaHost }] : [],
  },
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
