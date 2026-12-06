import fs from "node:fs";
import path from "node:path";

export interface Config {
  dataDir: string;
  sender: {
    name: string;
    company: string;
    email: string;
    replyTo?: string;
    /** Required by CAN-SPAM: a valid postal address (street, PO box or registered mailbox). */
    physicalAddress: string;
    website?: string;
    phone?: string;
  };
  offer: {
    /** e.g. "$499 one-time" — leave blank to leave price out of emails. */
    price?: string;
    turnaround?: string;
  };
  outreach: {
    /** Hard ceiling on emails sent per local calendar day. Clamped to MAX_DAILY_CAP. */
    dailyCap: number;
    minSecondsBetweenSends: number;
    /** "eml" writes .eml files you send yourself. "smtp" sends through your own mail account. */
    transport: "eml" | "smtp";
    /** Where you host previews, e.g. https://previews.example.com — site URL becomes <base>/<leadId>/ */
    previewBaseUrl?: string;
    /** Optional one-click unsubscribe page. A reply-to-unsubscribe line is always included. */
    unsubscribeUrl?: string;
  };
  agent: {
    default: string;
    timeoutMinutes: number;
    /** Override or add agents: { "name": { "command": "x", "args": ["{prompt}"] } } */
    custom?: Record<string, { command: string; args: string[] }>;
  };
  sources: {
    /** Contact (email or URL) sent in the User-Agent to OSM services, as their usage policies require. */
    contact?: string;
    googlePlacesApiKeyEnv: string;
  };
  audit: {
    respectRobots: boolean;
    pagespeed: boolean;
    timeoutSeconds: number;
  };
}

export const MAX_DAILY_CAP = 100;
export const CONFIG_FILE = "upsite.config.json";

export const DEFAULT_CONFIG: Config = {
  dataDir: "upsite-data",
  sender: {
    name: "",
    company: "",
    email: "",
    replyTo: "",
    physicalAddress: "",
    website: "",
    phone: "",
  },
  offer: { price: "", turnaround: "this week" },
  outreach: {
    dailyCap: 20,
    minSecondsBetweenSends: 90,
    transport: "eml",
    previewBaseUrl: "",
    unsubscribeUrl: "",
  },
  agent: { default: "claude", timeoutMinutes: 15 },
  sources: { contact: "", googlePlacesApiKeyEnv: "GOOGLE_PLACES_API_KEY" },
  audit: { respectRobots: true, pagespeed: false, timeoutSeconds: 15 },
};

function merge<T>(base: T, over: any): T {
  if (over === undefined || over === null) return base;
  if (typeof base !== "object" || base === null || Array.isArray(base)) return over as T;
  const out: any = { ...base };
  for (const k of Object.keys(over)) out[k] = merge((base as any)[k], over[k]);
  return out;
}

export function loadConfig(cwd = process.cwd(), file?: string): Config {
  const p = path.resolve(cwd, file ?? process.env.UPSITE_CONFIG ?? CONFIG_FILE);
  let raw: any = {};
  if (fs.existsSync(p)) raw = JSON.parse(fs.readFileSync(p, "utf8"));
  const cfg = merge(DEFAULT_CONFIG, raw);
  cfg.dataDir = path.resolve(path.dirname(p), cfg.dataDir);
  cfg.outreach.dailyCap = Math.max(0, Math.min(MAX_DAILY_CAP, Number(cfg.outreach.dailyCap) || 0));
  return cfg;
}

export function writeDefaultConfig(cwd = process.cwd()): string {
  const p = path.resolve(cwd, CONFIG_FILE);
  if (fs.existsSync(p)) return p;
  fs.writeFileSync(p, JSON.stringify(DEFAULT_CONFIG, null, 2) + "\n");
  return p;
}

/** Things that must be filled in before any email can be sent. */
export function senderProblems(cfg: Config): string[] {
  const p: string[] = [];
  if (!cfg.sender.name.trim()) p.push("sender.name is empty");
  if (!cfg.sender.email.trim()) p.push("sender.email is empty");
  if (cfg.sender.physicalAddress.trim().length < 10)
    p.push("sender.physicalAddress is missing (a postal address is required in every commercial email)");
  return p;
}
