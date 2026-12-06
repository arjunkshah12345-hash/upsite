import http from "node:http";
import type { NewLead } from "./sources/osm.js";

/**
 * Fictional businesses in a fictional town, with fake websites served from localhost.
 * Email addresses use the reserved .example domain, so nothing can ever be delivered.
 */
const year = new Date().getFullYear();

const SITES: Record<string, { status?: number; delayMs?: number; html: string }> = {
  "bright-smile": {
    html: `<html><head><title>Bright Smile Dental</title><meta name="generator" content="Microsoft FrontPage 6.0"></head>
<body bgcolor="#ffffff"><center><font face="Arial" size="5" color="navy">Welcome to Bright Smile Dental!!!</font></center>
<table width="800" border="0"><tr><td><table width="780"><tr><td><font size="2">Family dentistry in Springfield. Call (555) 010-2233.</font></td></tr></table></td></tr></table>
<table width="800"><tr><td><a href="mailto:frontdesk@brightsmile.example">Email us</a></td></tr></table>
<p><font size="1">Copyright © 2014 Bright Smile Dental</font></p></body></html>`,
  },
  "daily-grind": {
    html: `<html><head><title>Coming Soon</title></head><body><h1>Future home of dailygrind.example</h1><p>This domain is parked. Website coming soon.</p></body></html>`,
  },
  "northside-auto": {
    html: `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Northside Auto Repair | Springfield</title><meta name="description" content="Honest auto repair in Springfield.">
<script type="application/ld+json">{"@context":"https://schema.org","@type":"AutoRepair","name":"Northside Auto Repair"}</script></head>
<body><h1>Northside Auto Repair</h1><a href="tel:+15550104455">Call (555) 010-4455</a> <a href="/book">Book a service</a><footer>© ${year} Northside Auto Repair</footer></body></html>`,
  },
  lumen: { status: 500, html: "<h1>Internal Server Error</h1>" },
  "oak-iron": {
    delayMs: 3200,
    html: `<html><head><title>Oak &amp; Iron Fitness</title><script src="/js/jquery-1.4.2.min.js"></script></head>
<body><marquee>Now open 6 days a week!</marquee><h2>Oak &amp; Iron Fitness</h2><p>Strength training in Springfield. Call 555-010-7788.</p>
<p>Contact: coach@oakiron.example</p><p>© 2017</p></body></html>`,
  },
};

export function startFixtureServer(): Promise<{ base: string; close: () => void }> {
  const server = http.createServer((req, res) => {
    const url = new URL(req.url ?? "/", "http://x");
    if (url.pathname === "/robots.txt") {
      res.writeHead(200, { "content-type": "text/plain" });
      return res.end("User-agent: *\nDisallow: /private/\n");
    }
    const key = url.pathname.split("/")[1];
    const site = SITES[key];
    if (!site) {
      res.writeHead(404);
      return res.end("not found");
    }
    setTimeout(() => {
      res.writeHead(site.status ?? 200, { "content-type": "text/html; charset=utf-8" });
      res.end(site.html);
    }, site.delayMs ?? 0);
  });
  return new Promise((resolve) => server.listen(0, "127.0.0.1", () => resolve({ base: `http://127.0.0.1:${(server.address() as any).port}`, close: () => server.close() })));
}

export function sampleLeads(base: string): NewLead[] {
  const common = { city: "Springfield", source: "sample" as const, sourceAttribution: "sample data" };
  return [
    { ...common, name: "Rosa's Taqueria", category: "restaurant", address: "412 Elm St, Springfield", phone: "(555) 010-1100", email: "hola@rosastaqueria.example", emailSource: "listing", openingHours: "Mo-Sa 11:00-21:00; Su 12:00-18:00", sourceRef: "rosa" },
    { ...common, name: "Bright Smile Dental", category: "dentist", address: "88 Maple Ave, Springfield", phone: "(555) 010-2233", website: `${base}/bright-smile/`, openingHours: "Mo-Fr 08:00-17:00", sourceRef: "bright" },
    { ...common, name: "Kowalski Plumbing & Heating", category: "plumber", address: "1550 Industrial Rd, Springfield", phone: "(555) 010-3344", email: "office@kowalskiplumbing.example", emailSource: "listing", website: "https://www.facebook.com/kowalskiplumbing.example", openingHours: "Mo-Fr 07:00-18:00; Sa 08:00-12:00", sourceRef: "kowalski" },
    { ...common, name: "The Daily Grind Café", category: "café", address: "9 Station Sq, Springfield", phone: "(555) 010-5566", email: "hi@dailygrind.example", emailSource: "listing", website: `${base}/daily-grind/`, openingHours: "Mo-Fr 06:30-15:00; Sa,Su 08:00-14:00", sourceRef: "grind" },
    { ...common, name: "Northside Auto Repair", category: "auto repair shop", address: "2200 North Blvd, Springfield", phone: "(555) 010-4455", website: `${base}/northside-auto/`, sourceRef: "northside" },
    { ...common, name: "Lumen Hair Studio", category: "salon", address: "31 Market St, Springfield", phone: "(555) 010-6677", email: "book@lumenhair.example", emailSource: "listing", website: `${base}/lumen/`, openingHours: "Tu-Sa 09:00-19:00", sourceRef: "lumen" },
    { ...common, name: "Oak & Iron Fitness", category: "gym", address: "700 Mill Ln, Springfield", phone: "555-010-7788", website: `${base}/oak-iron/`, openingHours: "Mo-Sa 05:30-21:00", sourceRef: "oak" },
  ];
}

export const DEMO_SENDER = {
  name: "Sam Rivera",
  company: "Rivera Web Studio (demo)",
  email: "sam@riverawebstudio.example",
  replyTo: "sam@riverawebstudio.example",
  physicalAddress: "100 Example Street, Suite 1, Springfield, ST 00000",
  website: "",
  phone: "",
};
