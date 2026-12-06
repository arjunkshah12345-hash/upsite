/**
 * Plain-English categories mapped to OpenStreetMap tags and Google search words.
 * Pass any unknown category as a raw OSM tag, e.g. `--category shop=bicycle`.
 */
export const CATEGORIES: Record<string, { osm: string[]; label: string }> = {
  restaurant: { osm: ["amenity=restaurant"], label: "restaurant" },
  cafe: { osm: ["amenity=cafe"], label: "café" },
  bakery: { osm: ["shop=bakery"], label: "bakery" },
  bar: { osm: ["amenity=bar", "amenity=pub"], label: "bar" },
  salon: { osm: ["shop=hairdresser", "shop=beauty"], label: "salon" },
  barber: { osm: ["shop=hairdresser"], label: "barbershop" },
  nails: { osm: ["shop=beauty"], label: "nail salon" },
  spa: { osm: ["leisure=spa", "shop=massage"], label: "spa" },
  dentist: { osm: ["amenity=dentist", "healthcare=dentist"], label: "dentist" },
  doctor: { osm: ["amenity=doctors", "healthcare=doctor"], label: "medical practice" },
  chiropractor: { osm: ["healthcare=chiropractor"], label: "chiropractor" },
  vet: { osm: ["amenity=veterinary"], label: "vet" },
  plumber: { osm: ["craft=plumber"], label: "plumber" },
  electrician: { osm: ["craft=electrician"], label: "electrician" },
  hvac: { osm: ["craft=hvac"], label: "heating and cooling company" },
  roofer: { osm: ["craft=roofer"], label: "roofer" },
  carpenter: { osm: ["craft=carpenter"], label: "carpenter" },
  painter: { osm: ["craft=painter"], label: "painter" },
  locksmith: { osm: ["shop=locksmith", "craft=locksmith"], label: "locksmith" },
  "auto-repair": { osm: ["shop=car_repair"], label: "auto repair shop" },
  "car-wash": { osm: ["amenity=car_wash"], label: "car wash" },
  florist: { osm: ["shop=florist"], label: "florist" },
  gym: { osm: ["leisure=fitness_centre"], label: "gym" },
  yoga: { osm: ["leisure=fitness_centre", "sport=yoga"], label: "yoga studio" },
  lawyer: { osm: ["office=lawyer"], label: "law firm" },
  accountant: { osm: ["office=accountant", "office=tax_advisor"], label: "accountant" },
  "real-estate": { osm: ["office=estate_agent"], label: "real estate agency" },
  photographer: { osm: ["craft=photographer", "shop=photo"], label: "photographer" },
  tattoo: { osm: ["shop=tattoo"], label: "tattoo studio" },
  "pet-grooming": { osm: ["shop=pet_grooming"], label: "pet groomer" },
  "dry-cleaning": { osm: ["shop=dry_cleaning", "shop=laundry"], label: "dry cleaner" },
  hardware: { osm: ["shop=hardware", "shop=doityourself"], label: "hardware store" },
  clothes: { osm: ["shop=clothes", "shop=boutique"], label: "boutique" },
  jeweller: { osm: ["shop=jewelry"], label: "jeweler" },
  bike: { osm: ["shop=bicycle"], label: "bike shop" },
  butcher: { osm: ["shop=butcher"], label: "butcher" },
  tailor: { osm: ["shop=tailor", "craft=tailor"], label: "tailor" },
};

export function resolveCategory(input: string): { key: string; osm: string[]; label: string } {
  const k = input.trim().toLowerCase().replace(/\s+/g, "-");
  if (CATEGORIES[k]) return { key: k, ...CATEGORIES[k] };
  if (/^[a-z_:]+=[a-z0-9_;:-]+$/i.test(input.trim())) {
    const v = input.split("=")[1].replace(/_/g, " ");
    return { key: input.trim(), osm: [input.trim()], label: v };
  }
  throw new Error(
    `Unknown category "${input}". Use one of: ${Object.keys(CATEGORIES).join(", ")} — or a raw OSM tag like shop=bicycle.`,
  );
}

/** Rough design direction per kind of business, used in the site brief. */
export function designFamily(category: string): string {
  const c = category.toLowerCase();
  if (/(salon|barber|nail|beauty|spa|tattoo|hair)/.test(c)) return "beauty";
  if (/(restaurant|cafe|café|bakery|\bbar\b|\bpub\b|butcher|food|pizza|coffee)/.test(c)) return "food";
  if (/(dent|doctor|medical|chiro|vet|clinic|health|physio)/.test(c)) return "health";
  if (/(plumb|electric|hvac|heating|roof|carpent|paint|locksmith|repair|car|auto|clean|handy|contractor)/.test(c)) return "trades";
  if (/(law|account|tax|real estate|estate|insurance|financ|consult)/.test(c)) return "professional";
  if (/(gym|yoga|fitness|pilates|martial|dance)/.test(c)) return "fitness";
  return "retail";
}
