import type { NextConfig } from "next";

const repoName = "upsite";
const isGithubPages = process.env.GITHUB_PAGES === "true";

const nextConfig: NextConfig = {
  // A fully static site: `npm run build` writes ./out, which any static host can serve
  // (Vercel, Netlify, Cloudflare Pages, GitHub Pages).
  output: "export",
  images: { unoptimized: true },
  // Project Pages live at /<repo>, so prefix assets and routes when building for GH Pages.
  basePath: isGithubPages ? `/${repoName}` : undefined,
  assetPrefix: isGithubPages ? `/${repoName}/` : undefined,
  trailingSlash: true,
  // The site lives inside the Upsite repo, which has its own lockfile.
  outputFileTracingRoot: process.cwd(),
};

export default nextConfig;
