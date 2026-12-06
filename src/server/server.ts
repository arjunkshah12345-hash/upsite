import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
import { senderProblems, type Config } from "../config.js";
import type { Store } from "../store.js";
import type { Lead } from "../types.js";
import { auditOne, findBusinesses } from "../pipeline.js";
import { generateSite } from "../generate/index.js";
import { agentNames, detectAgents } from "../generate/agents.js";
import { approveDraft, draftEmail, editDraft, previewLink } from "../outreach/compose.js";
import { SendBlocked, checkSendable, sendOne } from "../outreach/send.js";
import { CATEGORIES } from "../sources/categories.js";
import { VERSION } from "../version.js";

const here = path.dirname(fileURLToPath(import.meta.url));
const UI_FILE = path.resolve(here, "../../ui/index.html");

interface Job {
  id: string;
  kind: string;
  leadId?: string;
  status: "running" | "done" | "error";
  log: string[];
  error?: string;
  startedAt: string;
}

const MIME: Record<string, string> = {
  ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".json": "application/json",
  ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp",
  ".ico": "image/x-icon", ".woff2": "font/woff2", ".txt": "text/plain",
};

export function startServer(store: Store, cfg: Config, opts: { port?: number; host?: string } = {}) {
  const token = crypto.randomBytes(24).toString("hex");
  const jobs = new Map<string, Job>();
  const host = opts.host ?? "127.0.0.1";

  function startJob(kind: string, leadId: string | undefined, fn: (log: (s: string) => void) => Promise<unknown>): Job {
    const job: Job = { id: crypto.randomBytes(6).toString("hex"), kind, leadId, status: "running", log: [], startedAt: new Date().toISOString() };
    jobs.set(job.id, job);
    const log = (s: string) => {
      job.log.push(s);
      if (job.log.length > 300) job.log.shift();
    };
    fn(log).then(
      () => (job.status = "done"),
      (e) => {
        job.status = "error";
        job.error = e?.message ?? String(e);
      },
    );
    return job;
  }

  function summary(l: Lead) {
    return {
      id: l.id, name: l.name, category: l.category, city: l.city, website: l.website, email: l.email, status: l.status,
      score: l.audit?.score, grade: l.audit?.grade, topIssue: l.audit?.issues[0]?.label, hasSite: !!l.site, source: l.source,
    };
  }

  function state() {
    const today = store.sendsToday();
    return {
      version: VERSION,
      leads: store.listLeads().map(summary),
      sentToday: today.length,
      dailyCap: cfg.outreach.dailyCap,
      transport: cfg.outreach.transport,
      senderProblems: senderProblems(cfg),
      agents: detectAgents(cfg.agent.custom),
      agentChoices: agentNames(cfg.agent.custom),
      defaultAgent: cfg.agent.default,
      categories: Object.keys(CATEGORIES),
      jobs: [...jobs.values()].filter((j) => j.status === "running" || Date.now() - Date.parse(j.startedAt) < 10 * 60_000).map(({ log, ...j }) => ({ ...j, last: log.at(-1) })),
    };
  }

  function send(res: http.ServerResponse, code: number, body: unknown, headers: Record<string, string> = {}) {
    const isBuf = Buffer.isBuffer(body) || typeof body === "string";
    res.writeHead(code, { "content-type": isBuf ? "text/plain; charset=utf-8" : "application/json", "cache-control": "no-store", ...headers });
    res.end(isBuf ? body : JSON.stringify(body));
  }

  function serveFile(res: http.ServerResponse, root: string, rel: string, sandbox: boolean) {
    const target = path.resolve(root, "." + path.sep + decodeURIComponent(rel || "index.html"));
    if (!target.startsWith(path.resolve(root) + path.sep) && target !== path.resolve(root)) return send(res, 403, "Forbidden");
    let file = target;
    if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, "index.html");
    if (!fs.existsSync(file)) return send(res, 404, "Not found");
    const headers: Record<string, string> = { "content-type": MIME[path.extname(file).toLowerCase()] ?? "application/octet-stream", "cache-control": "no-store" };
    // Generated sites are untrusted output: give them an opaque origin so they can't reach the API.
    if (sandbox) headers["content-security-policy"] = "sandbox allow-scripts allow-popups allow-popups-to-escape-sandbox";
    res.writeHead(200, headers);
    fs.createReadStream(file).pipe(res);
  }

  async function readJson(req: http.IncomingMessage): Promise<any> {
    let raw = "";
    for await (const c of req) {
      raw += c;
      if (raw.length > 1_000_000) throw new Error("Body too large");
    }
    return raw ? JSON.parse(raw) : {};
  }

  const server = http.createServer(async (req, res) => {
    try {
      // DNS-rebinding guard: only answer requests addressed to localhost.
      const h = (req.headers.host ?? "").replace(/:\d+$/, "");
      if (!["127.0.0.1", "localhost", "[::1]"].includes(h)) return send(res, 403, "Forbidden host");
      const url = new URL(req.url ?? "/", "http://localhost");
      const p = url.pathname;

      if (req.method === "GET" && p === "/") {
        const html = fs.readFileSync(UI_FILE, "utf8").replace("__UPSITE_TOKEN__", token);
        return send(res, 200, html, { "content-type": "text/html; charset=utf-8" });
      }
      let m = p.match(/^\/preview\/([a-z0-9-]+)\/(.*)$/);
      if (req.method === "GET" && m) return serveFile(res, store.siteDir(m[1]), m[2], true);
      m = p.match(/^\/preview\/([a-z0-9-]+)$/);
      if (req.method === "GET" && m) {
        res.writeHead(302, { location: `/preview/${m[1]}/` });
        return res.end();
      }
      m = p.match(/^\/screenshots\/([a-z0-9-]+)\.png$/);
      if (req.method === "GET" && m) return serveFile(res, path.join(store.root, "screenshots"), `${m[1]}.png`, true);

      if (!p.startsWith("/api/")) return send(res, 404, "Not found");
      if (req.headers["x-upsite-token"] !== token) return send(res, 403, { error: "Bad token. Reload the page." });

      if (req.method === "GET" && p === "/api/state") return send(res, 200, state());
      m = p.match(/^\/api\/jobs\/([a-f0-9]+)$/);
      if (req.method === "GET" && m) {
        const j = jobs.get(m[1]);
        return j ? send(res, 200, j) : send(res, 404, { error: "No such job" });
      }
      m = p.match(/^\/api\/leads\/([a-z0-9-]+)$/);
      if (req.method === "GET" && m) {
        const l = store.mustGetLead(m[1]);
        let sendable: string | null = null;
        try {
          if (l.draft?.approvedAt) checkSendable(store, l, cfg);
        } catch (e) {
          sendable = (e as Error).message;
        }
        return send(res, 200, { lead: l, previewLink: previewLink(l, cfg), sendBlockedReason: sendable });
      }

      if (req.method !== "POST") return send(res, 405, { error: "Method not allowed" });
      const body = await readJson(req);

      if (p === "/api/find") {
        const job = startJob("find", undefined, async (log) => {
          log(`Searching ${body.source ?? "osm"} for ${body.category ?? "businesses"} in ${body.area ?? body.csv}…`);
          const r = await findBusinesses(store, cfg, { source: body.source ?? "osm", area: body.area, category: body.category, radiusKm: Number(body.radiusKm) || undefined, limit: Number(body.limit) || undefined, csv: body.csv });
          log(`Added ${r.added.length}, skipped ${r.skipped} already in your list.`);
          for (const l of r.added) {
            await auditOne(store, cfg, l);
            log(`Checked ${l.name}`);
          }
        });
        return send(res, 202, { job: job.id });
      }

      m = p.match(/^\/api\/leads\/([a-z0-9-]+)\/([a-z-]+)$/);
      if (!m) return send(res, 404, { error: "Not found" });
      const [, id, action] = m;
      const lead = store.mustGetLead(id);

      switch (action) {
        case "audit": {
          const job = startJob("audit", id, async (log) => {
            await auditOne(store, cfg, store.mustGetLead(id));
            log("Audit done.");
          });
          return send(res, 202, { job: job.id });
        }
        case "generate": {
          const agent = String(body.agent || cfg.agent.default);
          const job = startJob("generate", id, async (log) => {
            await generateSite(store, store.mustGetLead(id), cfg, { agent, onLine: log });
            log("Site ready.");
          });
          return send(res, 202, { job: job.id });
        }
        case "draft": {
          const writer = String(body.writer || "template");
          const job = startJob("draft", id, async (log) => {
            store.saveLead(await draftEmail(store.mustGetLead(id), cfg, { writer, logDir: path.join(store.root, "logs") }));
            log("Draft ready.");
          });
          return send(res, 202, { job: job.id });
        }
        case "edit":
          return send(res, 200, store.saveLead(editDraft(lead, cfg, { to: body.to, subject: body.subject, body: body.body })));
        case "approve":
          return send(res, 200, store.saveLead(approveDraft(lead, cfg)));
        case "unapprove":
          if (lead.draft) {
            delete lead.draft.approvedAt;
            delete lead.draft.approvedHash;
            lead.status = "drafted";
          }
          return send(res, 200, store.saveLead(lead));
        case "send": {
          // The UI makes you confirm the exact recipient; we check it matches.
          if (!lead.draft || body.confirmTo !== lead.draft.to) return send(res, 400, { error: "Confirm the recipient address to send." });
          const rec = await sendOne(store, lead, cfg);
          return send(res, 200, rec);
        }
        case "skip":
          lead.status = "skipped";
          return send(res, 200, store.saveLead(lead));
        case "suppress": {
          const who = lead.draft?.to || lead.email;
          if (who) store.suppress(who);
          lead.status = "unsubscribed";
          return send(res, 200, store.saveLead(lead));
        }
        case "public-url":
          if (body.url && !/^https:\/\//.test(body.url)) return send(res, 400, { error: "Use an https:// URL." });
          lead.site = lead.site ? { ...lead.site, publicUrl: body.url || undefined } : lead.site;
          return send(res, 200, store.saveLead(lead));
        default:
          return send(res, 404, { error: "Unknown action" });
      }
    } catch (e: any) {
      const code = e instanceof SendBlocked ? 409 : 400;
      return send(res, code, { error: e?.message ?? String(e) });
    }
  });

  return new Promise<{ url: string; close: () => void; token: string }>((resolve) => {
    server.listen(opts.port ?? 4747, host, () => {
      const addr = server.address() as any;
      resolve({ url: `http://localhost:${addr.port}`, close: () => server.close(), token });
    });
  });
}
