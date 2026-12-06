#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import readline from "node:readline/promises";
import { loadConfig, senderProblems, writeDefaultConfig, CONFIG_FILE, type Config } from "./config.js";
import { Store } from "./store.js";
import type { Lead } from "./types.js";
import { auditMany, findBusinesses } from "./pipeline.js";
import { generateSite } from "./generate/index.js";
import { detectAgents } from "./generate/agents.js";
import { approveDraft, draftEmail, previewLink } from "./outreach/compose.js";
import { SendBlocked, sendOne } from "./outreach/send.js";
import { startServer } from "./server/server.js";
import { DEMO_SENDER, sampleLeads, startFixtureServer } from "./demo.js";
import { CATEGORIES } from "./sources/categories.js";
import { VERSION } from "./version.js";

type Flags = Record<string, string | boolean>;
function parseArgs(argv: string[]): { cmd: string; pos: string[]; flags: Flags } {
  const [cmd = "help", ...rest] = argv;
  const pos: string[] = [];
  const flags: Flags = {};
  for (let i = 0; i < rest.length; i++) {
    const a = rest[i];
    if (a.startsWith("--")) {
      const [k, v] = a.slice(2).split("=", 2);
      if (v !== undefined) flags[k] = v;
      else if (k.startsWith("no-")) flags[k.slice(3)] = false;
      else if (rest[i + 1] && !rest[i + 1].startsWith("--")) flags[k] = rest[++i];
      else flags[k] = true;
    } else pos.push(a);
  }
  return { cmd, pos, flags };
}

const c = {
  dim: (s: string) => (process.stdout.isTTY ? `\x1b[2m${s}\x1b[0m` : s),
  bold: (s: string) => (process.stdout.isTTY ? `\x1b[1m${s}\x1b[0m` : s),
  red: (s: string) => (process.stdout.isTTY ? `\x1b[31m${s}\x1b[0m` : s),
  yellow: (s: string) => (process.stdout.isTTY ? `\x1b[33m${s}\x1b[0m` : s),
  green: (s: string) => (process.stdout.isTTY ? `\x1b[32m${s}\x1b[0m` : s),
};
const gradeColor = (g?: string) => (g === "hot" ? c.red : g === "warm" ? c.yellow : g === "cold" ? c.green : c.dim);

function row(l: Lead) {
  const score = l.audit ? String(l.audit.score).padStart(3) : "  –";
  return `${gradeColor(l.audit?.grade)(score)}  ${l.name.padEnd(32).slice(0, 32)} ${c.dim((l.status).padEnd(12))} ${c.dim(l.audit?.issues[0]?.label ?? (l.website ? "not checked" : "no website"))}  ${c.dim(l.id)}`;
}

async function ask(q: string): Promise<string> {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  try {
    return (await rl.question(q)).trim();
  } finally {
    rl.close();
  }
}

const HELP = `upsite ${VERSION} — find local businesses with weak websites, build them a better one
with your own coding agent, and draft a personal email you approve before anything is sent.

Getting started
  upsite demo                         Run the whole pipeline on sample data and open the UI
  upsite init                         Create ${CONFIG_FILE} (fill in your sender details)
  upsite doctor                       Check config and which coding agents are installed

Pipeline
  upsite find --area "Austin, TX" --category plumber [--source osm|google] [--radius 8] [--limit 40]
  upsite find --csv my-list.csv
  upsite audit [id ...]               Check websites (default: everything not yet checked)
  upsite list [--grade hot|warm|cold] [--status drafted]
  upsite show <id>
  upsite generate <id ...> [--agent claude|codex|gemini|cursor|opencode|template]
  upsite generate --top 5 [--min-score 40]
  upsite draft <id ...> [--writer template|claude|...]
  upsite approve <id>                 Read the email, then approve it (one at a time)
  upsite send <id> [--transport eml|smtp]   Send ONE approved email (asks you to confirm)
  upsite run --area "..." --category ... [--top 5] [--agent ...]   find → audit → generate → draft (never sends)

Other
  upsite ui [--port 4747]             Local web app (http://localhost:4747)
  upsite export <id> [--out ./site]   Copy a generated site somewhere to deploy it
  upsite suppress <email|domain>      Never contact this address or domain
  upsite skip <id>

Categories: ${Object.keys(CATEGORIES).join(", ")} (or any OSM tag like shop=bicycle)
`;

async function main() {
  const { cmd, pos, flags } = parseArgs(process.argv.slice(2));
  if (cmd === "help" || cmd === "--help" || cmd === "-h") return console.log(HELP);
  if (cmd === "--version" || cmd === "version") return console.log(VERSION);
  if (cmd === "demo") return demo(flags);
  if (cmd === "init") {
    const p = writeDefaultConfig();
    console.log(`Wrote ${p}\nFill in "sender" (name, email, postal address) and "sources.contact" before finding or sending.`);
    return;
  }

  const cfg = loadConfig(process.cwd(), typeof flags.config === "string" ? flags.config : undefined);
  const store = new Store(cfg.dataDir);
  const leadsFor = (ids: string[]) => ids.map((id) => store.mustGetLead(id));

  switch (cmd) {
    case "doctor": {
      const sp = senderProblems(cfg);
      console.log(c.bold("Config"), fs.existsSync(CONFIG_FILE) ? CONFIG_FILE : c.yellow(`${CONFIG_FILE} not found — run \`upsite init\``));
      console.log(`  data: ${cfg.dataDir}`);
      console.log(`  sender: ${sp.length ? c.yellow(sp.join("; ")) : c.green("ok")}`);
      console.log(`  OSM contact: ${cfg.sources.contact ? c.green(cfg.sources.contact) : c.yellow("missing (needed for --source osm)")}`);
      console.log(`  Google Places key (${cfg.sources.googlePlacesApiKeyEnv}): ${process.env[cfg.sources.googlePlacesApiKeyEnv] ? c.green("set") : c.dim("not set (optional)")}`);
      console.log(`  sending: ${cfg.outreach.transport}, cap ${cfg.outreach.dailyCap}/day${cfg.outreach.transport === "smtp" ? (process.env.UPSITE_SMTP_HOST ? c.green(" (SMTP env set)") : c.yellow(" (SMTP env missing)")) : ""}`);
      console.log(c.bold("\nCoding agents"));
      for (const a of detectAgents(cfg.agent.custom)) console.log(`  ${a.installed ? c.green("✓") : c.dim("·")} ${a.name.padEnd(9)} ${c.dim(a.label + " — `" + a.command + "`")}`);
      console.log(`  ${c.green("✓")} template  ${c.dim("built-in, no AI")}`);
      return;
    }
    case "find": {
      const source = (flags.csv ? "csv" : (flags.source as string) || "osm") as "osm" | "google" | "csv";
      console.log(c.dim(`Searching ${source}…`));
      const r = await findBusinesses(store, cfg, {
        source,
        area: flags.area as string,
        category: flags.category as string,
        radiusKm: flags.radius ? Number(flags.radius) : undefined,
        limit: flags.limit ? Number(flags.limit) : undefined,
        csv: flags.csv as string,
      });
      console.log(`Added ${r.added.length} businesses (${r.skipped} already known). ${source === "osm" ? c.dim("Data © OpenStreetMap contributors, ODbL.") : ""}`);
      if (flags.audit !== false && r.added.length) {
        console.log(c.dim("Checking their websites…"));
        await auditMany(store, cfg, r.added, (l) => console.log(row(l)));
      }
      return;
    }
    case "audit": {
      const targets = pos.length ? leadsFor(pos) : store.listLeads().filter((l) => !l.audit || flags.all);
      if (!targets.length) return console.log("Nothing to check. Use --all to re-check everything.");
      await auditMany(store, cfg, targets, (l) => console.log(row(l)));
      return;
    }
    case "list": {
      const ls = store.listLeads().filter((l) => (!flags.grade || l.audit?.grade === flags.grade) && (!flags.status || l.status === flags.status));
      if (!ls.length) return console.log("No businesses yet. Try `upsite find` or `upsite demo`.");
      ls.forEach((l) => console.log(row(l)));
      return;
    }
    case "show": {
      const l = store.mustGetLead(pos[0]);
      console.log(c.bold(l.name), c.dim(`(${l.id})`));
      console.log(`${l.category} · ${l.address ?? l.city ?? ""} · ${l.phone ?? "no phone"} · ${l.email ?? "no email"}`);
      console.log(`Website: ${l.website ?? "none"}   Status: ${l.status}`);
      if (l.audit) {
        console.log(`\nScore ${gradeColor(l.audit.grade)(String(l.audit.score))}/100 (${l.audit.grade})`);
        l.audit.issues.forEach((i) => console.log(`  ${i.severity.padEnd(6)} ${i.label} — ${c.dim(i.detail)}`));
      }
      if (l.site) console.log(`\nSite: ${l.site.dir} (${l.site.agent})${l.site.warnings.length ? "\n  " + l.site.warnings.join("\n  ") : ""}`);
      if (l.draft) printDraft(l);
      return;
    }
    case "generate": {
      let targets = pos.length ? leadsFor(pos) : [];
      if (flags.top) {
        const min = Number(flags["min-score"] ?? 40);
        targets = store.listLeads().filter((l) => (l.audit?.score ?? 0) >= min && !l.site && !["skipped", "unsubscribed", "sent"].includes(l.status)).slice(0, Number(flags.top));
      }
      if (!targets.length) return console.log("Give lead ids, or --top N.");
      for (const l of targets) await gen(store, cfg, l, flags.agent as string | undefined);
      return;
    }
    case "draft": {
      for (const l of leadsFor(pos)) {
        const d = await draftEmail(l, cfg, { writer: (flags.writer as string) || "template", logDir: path.join(store.root, "logs") });
        store.saveLead(d);
        printDraft(d);
      }
      return;
    }
    case "approve": {
      if (pos.length !== 1) throw new Error("Approve one email at a time: upsite approve <id>");
      const l = store.mustGetLead(pos[0]);
      if (!l.draft) throw new Error("No draft yet. Run `upsite draft <id>` first.");
      printDraft(l);
      if (!flags.yes) {
        if (!process.stdin.isTTY) throw new Error("Run this in a terminal so you can read and confirm the email (or pass --yes after reading it with `upsite show`).");
        const a = await ask("\nApprove this exact email? Nothing is sent yet. [y/N] ");
        if (!/^y(es)?$/i.test(a)) return console.log("Not approved.");
      }
      store.saveLead(approveDraft(l, cfg));
      console.log(c.green("Approved."), `Send it with: upsite send ${l.id}`);
      return;
    }
    case "send": {
      if (pos.length !== 1) throw new Error("Upsite sends one email at a time: upsite send <id>");
      const l = store.mustGetLead(pos[0]);
      const transport = ((flags.transport as string) || cfg.outreach.transport) as "eml" | "smtp";
      if (!l.draft) throw new Error("No draft for this business.");
      const confirm = typeof flags.confirm === "string" ? flags.confirm : process.stdin.isTTY ? await ask(`Type ${c.bold(l.draft.to)} to send "${l.draft.subject}" via ${transport}: `) : "";
      if (confirm !== l.draft.to) throw new Error("Recipient not confirmed. Nothing sent.");
      try {
        const rec = await sendOne(store, l, cfg, { transport });
        console.log(c.green(transport === "smtp" ? `Sent to ${rec.to}.` : `Saved ${rec.file} — open it in your mail app and send it from there.`));
        console.log(c.dim(`${store.sendsToday().length}/${cfg.outreach.dailyCap} today`));
      } catch (e) {
        if (e instanceof SendBlocked) throw new Error(`Not sent: ${e.message}`);
        throw e;
      }
      return;
    }
    case "suppress": {
      if (!pos[0]) throw new Error("upsite suppress <email or domain>");
      store.suppress(pos[0]);
      for (const l of store.listLeads()) if (l.email && store.isSuppressed(l.email)) store.saveLead({ ...l, status: "unsubscribed" });
      console.log(`Won't contact ${pos[0]} again.`);
      return;
    }
    case "skip": {
      for (const l of leadsFor(pos)) store.saveLead({ ...l, status: "skipped" });
      return;
    }
    case "export": {
      const l = store.mustGetLead(pos[0]);
      if (!l.site) throw new Error("No generated site yet.");
      const out = path.resolve((flags.out as string) || `./export/${l.id}`);
      fs.cpSync(l.site.dir, out, { recursive: true });
      console.log(`Copied to ${out}. Deploy that folder anywhere static (Netlify Drop, Cloudflare Pages, GitHub Pages), then:\n  set outreach.previewBaseUrl, or paste the link in the UI, and redraft the email.`);
      return;
    }
    case "run": {
      const r = await findBusinesses(store, cfg, { source: ((flags.source as string) || "osm") as any, area: flags.area as string, category: flags.category as string, radiusKm: flags.radius ? Number(flags.radius) : undefined, limit: flags.limit ? Number(flags.limit) : 40, csv: flags.csv as string });
      console.log(`Found ${r.added.length} new businesses. Checking websites…`);
      await auditMany(store, cfg, r.added);
      const top = r.added.map((l) => store.mustGetLead(l.id)).filter((l) => (l.audit?.score ?? 0) >= Number(flags["min-score"] ?? 40)).sort((a, b) => b.audit!.score - a.audit!.score).slice(0, Number(flags.top ?? 5));
      console.log(`Building sites for the top ${top.length}…`);
      for (const l of top) {
        const g = await gen(store, cfg, l, flags.agent as string | undefined);
        if (g) store.saveLead(await draftEmail(g, cfg, { writer: (flags.writer as string) || "template", logDir: path.join(store.root, "logs") }));
      }
      console.log(`\nDone. Nothing was sent. Review and approve drafts with ${c.bold("upsite ui")}.`);
      return;
    }
    case "ui": {
      const s = await startServer(store, cfg, { port: flags.port ? Number(flags.port) : undefined });
      console.log(`Upsite is running at ${c.bold(s.url)}  ${c.dim("(Ctrl+C to stop)")}`);
      return;
    }
    default:
      console.log(HELP);
      process.exitCode = 1;
  }
}

async function gen(store: Store, cfg: Config, l: Lead, agent?: string): Promise<Lead | undefined> {
  const name = agent ?? cfg.agent.default;
  process.stdout.write(`${l.name} ${c.dim(`→ ${name}`)} … `);
  try {
    const g = await generateSite(store, l, cfg, { agent: name });
    console.log(c.green("done"), c.dim(path.join(g.site!.dir, "index.html")));
    g.site!.warnings.forEach((w) => console.log(c.yellow(`  ! ${w}`)));
    return g;
  } catch (e) {
    console.log(c.red("failed"));
    console.log(c.red(`  ${(e as Error).message}`));
    return undefined;
  }
}

function printDraft(l: Lead) {
  const d = l.draft!;
  console.log(`\n${c.dim("To:")}      ${d.to || c.yellow("(no address yet)")}`);
  console.log(`${c.dim("Subject:")} ${d.subject}  ${c.dim(d.subjectAlternatives.length ? `(or: ${d.subjectAlternatives.join(" / ")})` : "")}`);
  console.log(c.dim("─".repeat(60)));
  console.log(d.body);
  console.log(c.dim("─".repeat(60)));
  d.lintWarnings.forEach((w) => console.log(c.yellow(`! ${w}`)));
  if (d.approvedAt) console.log(c.green(`Approved ${d.approvedAt}`));
}

async function demo(flags: Flags) {
  const dir = path.resolve((flags.dir as string) || "upsite-demo");
  fs.mkdirSync(dir, { recursive: true });
  const cfgPath = path.join(dir, CONFIG_FILE);
  if (!fs.existsSync(cfgPath)) {
    fs.writeFileSync(cfgPath, JSON.stringify({ dataDir: "data", sender: DEMO_SENDER, offer: { price: "$600 one-time", turnaround: "this week" }, sources: { contact: "demo@riverawebstudio.example" }, agent: { default: "template" } }, null, 2));
  }
  const cfg = loadConfig(dir);
  const store = new Store(cfg.dataDir);
  const fixtures = await startFixtureServer();
  console.log(c.bold("Upsite demo"), c.dim(`— sample businesses in a made-up town. Data in ${dir}`));
  const { added } = store.upsertLeads(sampleLeads(fixtures.base));
  // Sample sites live on a random port each run; point existing leads at today's port.
  for (const l of store.listLeads()) {
    if (l.source === "sample" && l.website?.startsWith("http://127.0.0.1:")) {
      const u = new URL(l.website);
      l.website = `${fixtures.base}${u.pathname}`;
      store.saveLead(l);
    }
  }
  console.log(`Loaded ${added.length || "existing"} sample businesses. Checking their websites…\n`);
  await auditMany(store, cfg, store.listLeads().filter((l) => l.source === "sample"), (l) => console.log(row(l)));
  fixtures.close();
  const agent = (flags.agent as string) || "template";
  const top = store.listLeads().filter((l) => l.source === "sample" && (l.audit?.score ?? 0) >= 40);
  console.log(`\nBuilding new sites for the ${top.length} best leads with "${agent}"…`);
  for (const l of top) {
    const g = await gen(store, cfg, l, agent);
    if (g) store.saveLead(await draftEmail(g, cfg, { writer: (flags.writer as string) || "template" }));
  }
  const first = store.listLeads().find((l) => l.draft);
  if (first) {
    console.log(c.bold(`\nExample draft for ${first.name}:`));
    printDraft(first);
    if (!previewLink(first, cfg)) console.log(c.dim("(No preview link in demo emails: deploy a site and set outreach.previewBaseUrl to add one.)"));
  }
  console.log(`\nNothing was sent. Sample emails use the reserved .example domain.`);
  if (flags.ui !== false) {
    const s = await startServer(store, cfg, { port: flags.port ? Number(flags.port) : undefined });
    console.log(`\nOpen ${c.bold(s.url)} to review sites and drafts. ${c.dim("(Ctrl+C to stop)")}`);
  }
}

main().catch((e) => {
  console.error(c.red(e?.message ?? String(e)));
  process.exitCode = 1;
});
