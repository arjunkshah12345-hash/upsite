import type { NextConfig } from "next";

const repoName = "upsite";
const isGithubPages = process.env.GITHUB_PAGES === "true";
// Project Pages live at /<repo>. Empty string for local/dev hosts at the domain root.
const basePath = isGithubPages ? `/${repoName}` : "";

const nextConfig: NextConfig = {
  // A fully static site: `npm run build` writes ./out, which any static host can serve
  // (Vercel, Netlify, Cloudflare Pages, GitHub Pages).
  output: "export",
  images: { unoptimized: true },
  basePath: basePath || undefined,
  assetPrefix: basePath ? `${basePath}/` : undefined,
  trailingSlash: true,
  // Raw <img>/<iframe> paths need this; Next Link/Image already honor basePath.
  env: {
    NEXT_PUBLIC_BASE_PATH: basePath,
  },
  // The site lives inside the Upsite repo, which has its own lockfile.
  outputFileTracingRoot: process.cwd(),
};

export default nextConfig;
