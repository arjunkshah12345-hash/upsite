import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { buildOverpassQuery, parseOverpass, normalizeUrl } from "../src/sources/osm.js";
import { parseGooglePlaces } from "../src/sources/google.js";
import { importCsv, parseCsv } from "../src/sources/csv.js";
import { resolveCategory, designFamily } from "../src/sources/categories.js";
import { newStore, tmpDir } from "./helpers.js";

test("Overpass results become leads with address, contact and attribution", () => {
  const leads = parseOverpass(
    {
      elements: [
        { type: "node", id: 1, lat: 1, lon: 2, tags: { name: "Joe's Plumbing", "addr:housenumber": "12", "addr:street": "Main St", "addr:city": "Austin", phone: "+1 512 555 0100", website: "joesplumbing.example", "contact:email": "joe@joes.example" } },
        { type: "way", id: 2, center: { lat: 3, lon: 4 }, tags: { name: "No Site Co" } },
        { type: "node", id: 3, tags: {} },
      ],
    },
    "plumber",
    "Austin",
  );
  assert.equal(leads.length, 2);
  assert.equal(leads[0].address, "12 Main St, Austin");
  assert.equal(leads[0].website, "http://joesplumbing.example/");
  assert.equal(leads[0].emailSource, "listing");
  assert.equal(leads[0].sourceRef, "node/1");
  assert.match(leads[0].sourceAttribution, /OpenStreetMap/);
  assert.equal(leads[1].lat, 3);
  assert.equal(leads[1].website, undefined);
});

test("Overpass query asks only for named places around the point", () => {
  const q = buildOverpassQuery(["craft=plumber", "shop=x"], 30.2, -97.7, 5000, 50);
  assert.match(q, /nwr\["craft"="plumber"\]\["name"\]\(around:5000,30.2,-97.7\)/);
  assert.match(q, /out center tags 50/);
});

test("Google Places results skip closed businesses", () => {
  const leads = parseGooglePlaces(
    {
      places: [
        { id: "a", displayName: { text: "Open One" }, websiteUri: "https://open.example", rating: 4.6, userRatingCount: 12, businessStatus: "OPERATIONAL", regularOpeningHours: { weekdayDescriptions: ["Monday: 9 AM – 5 PM"] } },
        { id: "b", displayName: { text: "Closed One" }, businessStatus: "CLOSED_PERMANENTLY" },
      ],
    },
    "plumber",
  );
  assert.equal(leads.length, 1);
  assert.equal(leads[0].openingHours, "Monday: 9 AM – 5 PM");
  assert.equal(leads[0].reviewCount, 12);
});

test("CSV import handles quotes, commas and BOM", () => {
  assert.deepEqual(parseCsv('a,b\n"x, y","say ""hi"""\r\n'), [["a", "b"], ["x, y", 'say "hi"']]);
  const f = path.join(tmpDir(), "list.csv");
  fs.writeFileSync(f, '﻿name,category,website,email\n"Smith & Sons, Builders",carpenter,smithsons.example,info@smithsons.example\n,,\n');
  const leads = importCsv(f);
  assert.equal(leads.length, 1);
  assert.equal(leads[0].name, "Smith & Sons, Builders");
  assert.equal(leads[0].emailSource, "csv");
});

test("store dedupes the same business from repeated searches", () => {
  const { store } = newStore();
  const l = { name: "Same Co", category: "x", phone: "(555) 010-0000", source: "osm" as const, sourceRef: "node/9", sourceAttribution: "" };
  assert.equal(store.upsertLeads([l]).added.length, 1);
  assert.equal(store.upsertLeads([l, { ...l, sourceRef: "node/10" }]).added.length, 0);
});

test("categories resolve, and raw OSM tags pass through", () => {
  assert.deepEqual(resolveCategory("Auto Repair").osm, ["shop=car_repair"]);
  assert.deepEqual(resolveCategory("shop=bicycle").osm, ["shop=bicycle"]);
  assert.throws(() => resolveCategory("not a thing"), /Unknown category/);
  assert.equal(designFamily("barbershop"), "beauty");
  assert.equal(designFamily("bar"), "food");
  assert.equal(normalizeUrl("www.x.example; www.y.example"), "http://www.x.example/");
});
