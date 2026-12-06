import { spawnSync } from "node:child_process";
import fs from "node:fs";
import { pathToFileURL } from "node:url";
import { findOnPath } from "./generate/agents.js";

/**
 * Best-effort screenshot of a local HTML file. Uses Playwright if you've installed it
 * (`npm i -D playwright && npx playwright install chromium`), otherwise a local Chrome/Chromium
 * in headless mode. Returns false if neither is available — everything else still works.
 */
export async function takeScreenshot(htmlFile: string, outPng: string, width = 1280, height = 900): Promise<boolean> {
  const url = pathToFileURL(htmlFile).toString();
  try {
    const mod = "playwright";
    const pw: any = await import(mod);
    const browser = await pw.chromium.launch();
    try {
      const page = await browser.newPage({ viewport: { width, height } });
      await page.goto(url, { waitUntil: "load", timeout: 30_000 });
      await page.waitForTimeout(400);
      await page.screenshot({ path: outPng });
    } finally {
      await browser.close();
    }
    return fs.existsSync(outPng);
  } catch {
    /* fall through to a system browser */
  }
  const bin = ["chromium", "chromium-browser", "google-chrome", "google-chrome-stable", "chrome"].map((c) => findOnPath(c)).find(Boolean);
  if (!bin) return false;
  const r = spawnSync(bin, ["--headless=new", "--disable-gpu", "--hide-scrollbars", `--window-size=${width},${height}`, `--screenshot=${outPng}`, url], {
    timeout: 60_000,
    stdio: "ignore",
  });
  return r.status === 0 && fs.existsSync(outPng);
}
