import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import type { Lead, SendRecord } from "./types.js";

/** Plain JSON files on disk. Easy to inspect, back up, or put in git. */
export class Store {
  constructor(public readonly root: string) {
    for (const d of ["leads", "sites", "screenshots", "outbox", "logs"]) {
      fs.mkdirSync(path.join(root, d), { recursive: true });
    }
  }

  private leadPath(id: string) {
    if (!/^[a-z0-9-]+$/.test(id)) throw new Error(`Bad lead id: ${id}`);
    return path.join(this.root, "leads", `${id}.json`);
  }

  siteDir(id: string) {
    this.leadPath(id); // validates id
    return path.join(this.root, "sites", id);
  }

  getLead(id: string): Lead | undefined {
    const p = this.leadPath(id);
    if (!fs.existsSync(p)) return undefined;
    return JSON.parse(fs.readFileSync(p, "utf8"));
  }

  mustGetLead(id: string): Lead {
    const l = this.getLead(id);
    if (!l) throw new Error(`No lead with id "${id}". Run \`upsite list\` to see ids.`);
    return l;
  }

  saveLead(lead: Lead): Lead {
    lead.updatedAt = new Date().toISOString();
    const p = this.leadPath(lead.id);
    const tmp = p + ".tmp";
    fs.writeFileSync(tmp, JSON.stringify(lead, null, 2));
    fs.renameSync(tmp, p);
    return lead;
  }

  listLeads(): Lead[] {
    const dir = path.join(this.root, "leads");
    return fs
      .readdirSync(dir)
      .filter((f) => f.endsWith(".json"))
      .map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), "utf8")) as Lead)
      .sort((a, b) => (b.audit?.score ?? -1) - (a.audit?.score ?? -1) || a.name.localeCompare(b.name));
  }

  /** Insert new leads, skipping ones we already have (same source ref, or same name + phone). */
  upsertLeads(incoming: Omit<Lead, "id" | "createdAt" | "updatedAt" | "status">[]): { added: Lead[]; skipped: number } {
    const existing = this.listLeads();
    const refs = new Set(existing.map((l) => `${l.source}:${l.sourceRef}`));
    const keys = new Set(existing.map(dedupeKey));
    const added: Lead[] = [];
    let skipped = 0;
    for (const raw of incoming) {
      const k = dedupeKey(raw);
      if (refs.has(`${raw.source}:${raw.sourceRef}`) || keys.has(k)) {
        skipped++;
        continue;
      }
      const now = new Date().toISOString();
      const lead: Lead = { ...raw, id: makeId(raw.name, `${raw.source}:${raw.sourceRef}`), createdAt: now, updatedAt: now, status: "new" };
      this.saveLead(lead);
      refs.add(`${raw.source}:${raw.sourceRef}`);
      keys.add(k);
      added.push(lead);
    }
    return { added, skipped };
  }

  // ---- suppression (do-not-contact) ----
  private suppressionPath() {
    return path.join(this.root, "suppression.json");
  }
  getSuppression(): string[] {
    const p = this.suppressionPath();
    return fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, "utf8")) : [];
  }
  suppress(entry: string) {
    const list = new Set(this.getSuppression());
    list.add(entry.trim().toLowerCase());
    fs.writeFileSync(this.suppressionPath(), JSON.stringify([...list].sort(), null, 2));
  }
  isSuppressed(email: string): boolean {
    const e = email.trim().toLowerCase();
    const domain = e.split("@")[1] ?? "";
    return this.getSuppression().some((s) => s === e || s === domain || s === `@${domain}`);
  }

  // ---- send log ----
  private sendsPath() {
    return path.join(this.root, "sends.jsonl");
  }
  getSends(): SendRecord[] {
    const p = this.sendsPath();
    if (!fs.existsSync(p)) return [];
    return fs
      .readFileSync(p, "utf8")
      .split("\n")
      .filter(Boolean)
      .map((l) => JSON.parse(l));
  }
  logSend(r: SendRecord) {
    fs.appendFileSync(this.sendsPath(), JSON.stringify(r) + "\n");
  }
  sendsToday(now = new Date()): SendRecord[] {
    const day = localDay(now);
    return this.getSends().filter((s) => localDay(new Date(s.at)) === day);
  }
}

export function localDay(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function dedupeKey(l: { name: string; phone?: string; address?: string }) {
  const n = l.name.toLowerCase().replace(/[^a-z0-9]/g, "");
  const p = (l.phone ?? "").replace(/\D/g, "").slice(-10);
  return `${n}|${p || (l.address ?? "").toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 20)}`;
}

export function slugify(s: string): string {
  return s
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40) || "business";
}

export function makeId(name: string, ref: string): string {
  const h = crypto.createHash("sha1").update(ref).digest("hex").slice(0, 6);
  return `${slugify(name)}-${h}`;
}
