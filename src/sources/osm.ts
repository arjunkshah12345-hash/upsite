import type { Lead } from "../types.js";
import { fetchText, userAgent } from "../util/http.js";
import { resolveCategory } from "./categories.js";

export type NewLead = Omit<Lead, "id" | "createdAt" | "updatedAt" | "status">;

export const OSM_ATTRIBUTION = "© OpenStreetMap contributors (ODbL)";
const NOMINATIM = process.env.UPSITE_NOMINATIM_URL ?? "https://nominatim.openstreetmap.org";
const OVERPASS = process.env.UPSITE_OVERPASS_URL ?? "https://overpass-api.de/api/interpreter";

export interface Area {
  lat: number;
  lon: number;
  displayName: string;
}

/**
 * Geocode a place name with Nominatim.
 * Usage policy: max 1 request/second, identifying User-Agent. We make one request per search.
 * https://operations.osmfoundation.org/policies/nominatim/
 */
export async function geocode(area: string, contact: string): Promise<Area> {
  const url = `${NOMINATIM}/search?format=jsonv2&limit=1&q=${encodeURIComponent(area)}`;
  const res = await fetchText(url, { headers: { "user-agent": userAgent(contact), accept: "application/json" } });
  if (!res.ok) throw new Error(`Nominatim returned HTTP ${res.status}`);
  const arr = JSON.parse(res.text);
  if (!arr.length) throw new Error(`Couldn't find "${area}" on OpenStreetMap. Try "City, State" or "City, Country".`);
  return { lat: Number(arr[0].lat), lon: Number(arr[0].lon), displayName: arr[0].display_name };
}

export function buildOverpassQuery(osmTags: string[], lat: number, lon: number, radiusM: number, limit: number): string {
  const parts = osmTags.map((t) => {
    const [k, v] = t.split("=");
    return `nwr["${k}"="${v}"]["name"](around:${radiusM},${lat},${lon});`;
  });
  return `[out:json][timeout:60];(${parts.join("")});out center tags ${limit};`;
}

export function parseOverpass(json: any, categoryLabel: string, city?: string): NewLead[] {
  const out: NewLead[] = [];
  for (const el of json.elements ?? []) {
    const t = el.tags ?? {};
    if (!t.name) continue;
    if (t["disused:shop"] || t["disused:amenity"] || t.opening_hours === "closed") continue;
    const lat = el.lat ?? el.center?.lat;
    const lon = el.lon ?? el.center?.lon;
    const street = [t["addr:housenumber"], t["addr:street"]].filter(Boolean).join(" ");
    const cityName = t["addr:city"] ?? city;
    const address = [street, cityName, t["addr:state"], t["addr:postcode"]].filter(Boolean).join(", ");
    const website = t.website ?? t["contact:website"] ?? t.url;
    const email = t.email ?? t["contact:email"];
    out.push({
      name: t.name,
      category: categoryLabel,
      address: address || undefined,
      city: cityName,
      phone: t.phone ?? t["contact:phone"],
      email,
      emailSource: email ? "listing" : undefined,
      website: website ? normalizeUrl(website) : undefined,
      lat,
      lon,
      openingHours: t.opening_hours,
      source: "osm",
      sourceRef: `${el.type}/${el.id}`,
      sourceAttribution: OSM_ATTRIBUTION,
    });
  }
  return out;
}

export async function searchOsm(opts: {
  area: string;
  category: string;
  radiusKm?: number;
  limit?: number;
  contact?: string;
}): Promise<NewLead[]> {
  if (!opts.contact) {
    throw new Error(
      'OpenStreetMap asks every app to identify itself. Set "sources.contact" in upsite.config.json to your email or website, then try again.',
    );
  }
  const cat = resolveCategory(opts.category);
  const where = await geocode(opts.area, opts.contact);
  const radius = Math.round((opts.radiusKm ?? 8) * 1000);
  const q = buildOverpassQuery(cat.osm, where.lat, where.lon, radius, opts.limit ?? 100);
  const res = await fetchText(OVERPASS, {
    method: "POST",
    body: "data=" + encodeURIComponent(q),
    timeoutMs: 90_000,
    headers: { "user-agent": userAgent(opts.contact), "content-type": "application/x-www-form-urlencoded", accept: "application/json" },
  });
  if (res.status === 429) throw new Error("Overpass is rate limiting you. Wait a minute and try again.");
  if (!res.ok) throw new Error(`Overpass returned HTTP ${res.status}`);
  const city = opts.area.split(",")[0].trim();
  return parseOverpass(JSON.parse(res.text), cat.label, city).slice(0, opts.limit ?? 100);
}

export function normalizeUrl(u: string): string {
  let s = u.trim().split(/[;\s]/)[0];
  if (!/^https?:\/\//i.test(s)) s = "http://" + s;
  try {
    return new URL(s).toString();
  } catch {
    return s;
  }
}
