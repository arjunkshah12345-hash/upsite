import fs from "node:fs";
import path from "node:path";
import type { Config } from "../config.js";
import type { Store } from "../store.js";
import type { GeneratedSite, Lead } from "../types.js";
import { INSTRUCTION, resolveAgent, runAgent } from "./agents.js";
import { buildSiteBrief } from "./brief.js";
import { esc, previewNotice, renderTemplateSite } from "./template.js";
import { takeScreenshot } from "../screenshot.js";

export interface GenerateOptions {
  agent?: string;
  onLine?: (l: string) => void;
  screenshot?: boolean;
}

export async function generateSite(store: Store, lead: Lead, cfg: Config, opts: GenerateOptions = {}): Promise<Lead> {
  const agentName = opts.agent ?? cfg.agent.default;
  const dir = store.siteDir(lead.id);
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
  const t0 = Date.now();
  const log = path.join(store.root, "logs", `${lead.id}-generate-${Date.now()}.log`);

  if (agentName === "template") {
    fs.writeFileSync(path.join(dir, "index.html"), renderTemplateSite(lead, cfg));
  } else {
    const spec = resolveAgent(agentName, cfg.agent.custom);
    const brief = path.join(dir, "BRIEF.md");
    fs.writeFileSync(brief, buildSiteBrief(lead, cfg));
    opts.onLine?.(`Running ${spec.label} in ${dir} …`);
    let result;
    try {
      result = await runAgent(spec, { cwd: dir, prompt: INSTRUCTION, briefFile: brief, timeoutMs: cfg.agent.timeoutMinutes * 60_000, logFile: log, onLine: opts.onLine });
    } finally {
      // Keep the brief with the logs, not inside the site.
      if (fs.existsSync(brief)) fs.renameSync(brief, log.replace(/\.log$/, ".brief.md"));
    }
    if (result.timedOut) throw new Error(`${spec.label} timed out after ${cfg.agent.timeoutMinutes} minutes. See ${log}`);
    if (!fs.existsSync(path.join(dir, "index.html"))) {
      throw new Error(`${spec.label} finished (exit ${result.code}) without writing index.html. See ${log}`);
    }
  }

  const warnings = finalizeSite(dir, lead, cfg);
  const site: GeneratedSite = { dir, agent: agentName, generatedAt: new Date().toISOString(), durationMs: Date.now() - t0, warnings };
  if (opts.screenshot !== false) {
    const shot = path.join(store.root, "screenshots", `${lead.id}.png`);
    if (await takeScreenshot(path.join(dir, "index.html"), shot)) site.screenshot = shot;
  }
  lead.site = { ...site, publicUrl: lead.site?.publicUrl };
  if (["new", "audited", "generated"].includes(lead.status)) lead.status = "generated";
  return store.saveLead(lead);
}

/**
 * Checks whatever the agent produced and enforces the non-negotiables ourselves rather than
 * trusting the model: noindex, the "concept preview" notice, and a viewport tag.
 */
export function finalizeSite(dir: string, lead: Lead, cfg: Config): string[] {
  const warnings: string[] = [];
  const file = path.join(dir, "index.html");
  let html = fs.readFileSync(file, "utf8");
  if (!/<meta[^>]+name=["']viewport/i.test(html)) {
    html = html.replace(/<head[^>]*>/i, (m) => `${m}\n<meta name="viewport" content="width=device-width, initial-scale=1">`);
    warnings.push("Added a missing viewport tag.");
  }
  if (!/<meta[^>]+name=["']robots["'][^>]*noindex/i.test(html)) {
    html = html.replace(/<head[^>]*>/i, (m) => `${m}\n<meta name="robots" content="noindex">`);
  }
  if (!/data-upsite-notice/.test(html)) {
    const notice = `<p data-upsite-notice style="font:12px/1.4 system-ui,sans-serif;text-align:center;opacity:.7;margin:24px 12px">${esc(previewNotice(lead, cfg))}</p>`;
    html = /<\/body>/i.test(html) ? html.replace(/<\/body>/i, `${notice}\n</body>`) : html + notice;
  }
  fs.writeFileSync(file, html);

  if (!html.toLowerCase().includes(lead.name.toLowerCase().slice(0, 12))) warnings.push("The business name doesn't appear on the page.");
  if (lead.phone && !/href=["']tel:/i.test(html)) warnings.push("No tap-to-call link.");
  const ext = [...html.matchAll(/<script[^>]+src=["'](https?:)?\/\/([^/"']+)/gi)].map((m) => m[2]);
  if (ext.length) warnings.push(`Loads external scripts from: ${[...new Set(ext)].join(", ")}`);
  if (/<img[^>]+src=["']https?:\/\//i.test(html)) warnings.push("Hotlinks remote images — check you have the rights to use them.");
  if (/(testimonial|★★★★★|5 stars|"reviewBody"|years of experience|award-winning|#1 rated)/i.test(html))
    warnings.push("Mentions reviews, awards or experience — make sure every claim is true before showing it.");
  const size = dirSize(dir);
  if (size > 400_000) warnings.push(`Site is ${(size / 1024).toFixed(0)} KB — heavier than ideal.`);
  return warnings;
}

function dirSize(dir: string): number {
  let n = 0;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    n += e.isDirectory() ? dirSize(p) : fs.statSync(p).size;
  }
  return n;
}
