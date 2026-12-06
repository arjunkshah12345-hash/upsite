import type { Config } from "./config.js";
import type { Store } from "./store.js";
import type { Lead } from "./types.js";
import { auditLead } from "./audit/audit.js";
import { searchOsm, type NewLead } from "./sources/osm.js";
import { searchGoogle } from "./sources/google.js";
import { importCsv } from "./sources/csv.js";

export interface FindOptions {
  source: "osm" | "google" | "csv";
  area?: string;
  category?: string;
  radiusKm?: number;
  limit?: number;
  csv?: string;
}

export async function findBusinesses(store: Store, cfg: Config, o: FindOptions) {
  let found: NewLead[];
  if (o.source === "csv") {
    if (!o.csv) throw new Error("Give a CSV file with --csv path/to/file.csv");
    found = importCsv(o.csv);
  } else {
    if (!o.area || !o.category) throw new Error("Give both --area and --category.");
    if (o.source === "google") {
      const key = process.env[cfg.sources.googlePlacesApiKeyEnv];
      if (!key) throw new Error(`Set ${cfg.sources.googlePlacesApiKeyEnv} to your Google Places API key, or use --source osm (free).`);
      found = await searchGoogle({ area: o.area, category: o.category, limit: o.limit, apiKey: key });
    } else {
      found = await searchOsm({ area: o.area, category: o.category, radiusKm: o.radiusKm, limit: o.limit, contact: cfg.sources.contact });
    }
  }
  return store.upsertLeads(found);
}

export async function auditOne(store: Store, cfg: Config, lead: Lead): Promise<Lead> {
  lead.audit = await auditLead(lead, { respectRobots: cfg.audit.respectRobots, pagespeed: cfg.audit.pagespeed, timeoutMs: cfg.audit.timeoutSeconds * 1000 });
  if (!lead.email && lead.audit.emailsFound[0]) {
    lead.email = lead.audit.emailsFound[0];
    lead.emailSource = "their-website";
  }
  if (lead.status === "new") lead.status = "audited";
  return store.saveLead(lead);
}

/** Audit many leads with a small concurrency limit (be polite to small-business web hosts). */
export async function auditMany(store: Store, cfg: Config, leads: Lead[], onDone?: (l: Lead, i: number) => void, concurrency = 4): Promise<Lead[]> {
  const out: Lead[] = [];
  let i = 0;
  async function worker() {
    while (i < leads.length) {
      const idx = i++;
      const l = await auditOne(store, cfg, leads[idx]).catch((e) => {
        console.error(`  ! ${leads[idx].name}: ${e.message}`);
        return leads[idx];
      });
      out[idx] = l;
      onDone?.(l, idx);
    }
  }
  await Promise.all(Array.from({ length: Math.min(concurrency, leads.length) }, worker));
  return out;
}
