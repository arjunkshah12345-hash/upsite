import fs from "node:fs";
import { normalizeUrl, type NewLead } from "./osm.js";

/** Minimal RFC 4180 CSV parser (quoted fields, escaped quotes, CRLF). */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"' && text[i + 1] === '"') {
        field += '"';
        i++;
      } else if (c === '"') q = false;
      else field += c;
    } else if (c === '"') q = true;
    else if (c === ",") {
      row.push(field);
      field = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(field);
      if (row.some((f) => f.trim())) rows.push(row);
      row = [];
      field = "";
    } else field += c;
  }
  row.push(field);
  if (row.some((f) => f.trim())) rows.push(row);
  return rows;
}

/**
 * Import your own list. Header row required. Recognised columns:
 * name (required), category, address, city, phone, email, website, hours, notes
 */
export function importCsv(file: string): NewLead[] {
  const rows = parseCsv(fs.readFileSync(file, "utf8").replace(/^﻿/, ""));
  if (rows.length < 2) return [];
  const head = rows[0].map((h) => h.trim().toLowerCase());
  const col = (r: string[], n: string) => {
    const i = head.indexOf(n);
    return i >= 0 ? r[i]?.trim() || undefined : undefined;
  };
  if (!head.includes("name")) throw new Error('CSV needs a "name" column.');
  return rows.slice(1).flatMap((r, i) => {
    const name = col(r, "name");
    if (!name) return [];
    const website = col(r, "website");
    const email = col(r, "email");
    const lead: NewLead = {
      name,
      category: col(r, "category") ?? "local business",
      address: col(r, "address"),
      city: col(r, "city"),
      phone: col(r, "phone"),
      email,
      emailSource: email ? "csv" : undefined,
      website: website ? normalizeUrl(website) : undefined,
      openingHours: col(r, "hours"),
      notes: col(r, "notes"),
      source: "csv",
      sourceRef: `${file}#${i + 2}`,
      sourceAttribution: "your list",
    };
    return [lead];
  });
}
