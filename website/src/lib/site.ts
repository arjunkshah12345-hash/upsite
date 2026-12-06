// Everything on the page reads from here.
export const SITE = {
  name: "Upsite",
  tagline: "Better websites for local businesses, built by the coding agent you already pay for.",
  repo: "https://github.com/arjunkshah12345-hash/upsite",
  url: "https://arjunkshah12345-hash.github.io/upsite",
  version: "0.1.0",
} as const;

/** Prefix for public/ assets when the site is served under a subpath (GitHub Pages). */
export const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

export function asset(path: string): string {
  const p = path.startsWith("/") ? path : `/${path}`;
  return `${BASE_PATH}${p}`;
}

export const INSTALL = [
  `git clone ${SITE.repo}`,
  "cd upsite && npm install && npm run build && npm link",
  "upsite demo",
] as const;
