import type { Metadata, Viewport } from "next";
import { asset, SITE } from "@/lib/site";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: "Upsite · Better sites for local businesses, built by your coding agent",
  description:
    "Open-source and local. Upsite finds local businesses with bad or missing websites, has Claude Code, Codex or Gemini build each one a better site, and drafts a short email you approve before it's sent.",
  openGraph: {
    title: "Upsite",
    description: SITE.tagline,
    type: "website",
  },
  icons: { icon: asset("/icon.svg") },
};

export const viewport: Viewport = {
  themeColor: "#08080a",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-dvh overflow-x-hidden">{children}</body>
    </html>
  );
}
