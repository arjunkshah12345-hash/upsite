import { fetchText } from "../util/http.js";
import { normalizeUrl, type NewLead } from "./osm.js";
import { CATEGORIES } from "./categories.js";

export const GOOGLE_ATTRIBUTION = "Google Maps";
const ENDPOINT = process.env.UPSITE_GOOGLE_PLACES_URL ?? "https://places.googleapis.com/v1/places:searchText";
const FIELDS = [
  "places.id",
  "places.displayName",
  "places.formattedAddress",
  "places.nationalPhoneNumber",
  "places.websiteUri",
  "places.location",
  "places.rating",
  "places.userRatingCount",
  "places.regularOpeningHours.weekdayDescriptions",
  "places.primaryTypeDisplayName",
  "places.businessStatus",
  "nextPageToken",
].join(",");

/**
 * Google Places API (New) Text Search. Needs your own API key with billing enabled.
 * Follow the Google Maps Platform Terms: show attribution, and don't keep Places content
 * longer than the terms allow (place IDs may be kept; most other fields for up to 30 days).
 */
export async function searchGoogle(opts: { area: string; category: string; limit?: number; apiKey: string }): Promise<NewLead[]> {
  const label = CATEGORIES[opts.category.toLowerCase()]?.label ?? opts.category;
  const out: NewLead[] = [];
  let pageToken: string | undefined;
  const limit = Math.min(opts.limit ?? 60, 60);
  do {
    const res = await fetchText(ENDPOINT, {
      method: "POST",
      headers: { "content-type": "application/json", "X-Goog-Api-Key": opts.apiKey, "X-Goog-FieldMask": FIELDS },
      body: JSON.stringify({ textQuery: `${label} in ${opts.area}`, pageSize: 20, pageToken }),
    });
    if (!res.ok) throw new Error(`Google Places returned HTTP ${res.status}: ${res.text.slice(0, 300)}`);
    const json = JSON.parse(res.text);
    out.push(...parseGooglePlaces(json, label, opts.area.split(",")[0].trim()));
    pageToken = json.nextPageToken;
  } while (pageToken && out.length < limit);
  return out.slice(0, limit);
}

export function parseGooglePlaces(json: any, label: string, city?: string): NewLead[] {
  const out: NewLead[] = [];
  for (const p of json.places ?? []) {
    if (p.businessStatus && p.businessStatus !== "OPERATIONAL") continue;
    out.push({
      name: p.displayName?.text ?? "Unnamed",
      category: p.primaryTypeDisplayName?.text?.toLowerCase() ?? label,
      address: p.formattedAddress,
      city,
      phone: p.nationalPhoneNumber,
      website: p.websiteUri ? normalizeUrl(p.websiteUri) : undefined,
      lat: p.location?.latitude,
      lon: p.location?.longitude,
      openingHours: p.regularOpeningHours?.weekdayDescriptions?.join("; "),
      rating: p.rating,
      reviewCount: p.userRatingCount,
      source: "google",
      sourceRef: p.id,
      sourceAttribution: GOOGLE_ATTRIBUTION,
    });
  }
  return out;
}
