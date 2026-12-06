// Everything on the page reads from here.
export const SITE = {
  name: "Upsite",
  tagline: "Better websites for local businesses, built by the coding agent you already pay for.",
  repo: "https://github.com/arjunkshah12345-hash/upsite",
  url: "https://arjunkshah12345-hash.github.io/upsite",
  version: "0.1.0",
} as const;

export const INSTALL = [
  `git clone ${SITE.repo}`,
  "cd upsite && npm install && npm run build && npm link",
  "upsite demo",
] as const;
