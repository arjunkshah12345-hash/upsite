import type { Config } from "../config.js";
import type { Lead } from "../types.js";
import { designFamily } from "../sources/categories.js";

/**
 * Built-in generator: a polished, fast, single-file site made from the facts we have.
 * No AI needed — used for the demo, as a fallback, and as a baseline your agent must beat.
 */

interface Theme {
  bg: string;
  surface: string;
  ink: string;
  muted: string;
  accent: string;
  accentInk: string;
  heroFrom: string;
  heroTo: string;
  headFont: string;
  bodyFont: string;
  fontLink: string;
  tagline: (l: Lead) => string;
  offer: string[];
  steps: [string, string][];
  cta: string;
}

const THEMES: Record<string, Theme> = {
  food: {
    bg: "#fbf6ee", surface: "#ffffff", ink: "#2b1d14", muted: "#6f5b4b", accent: "#c2410c", accentInk: "#ffffff",
    heroFrom: "#3b2416", heroTo: "#7c2d12",
    headFont: "'Fraunces', Georgia, serif", bodyFont: "'Inter', system-ui, sans-serif",
    fontLink: "family=Fraunces:opsz,wght@9..144,600;9..144,800&family=Inter:wght@400;500;600",
    tagline: (l) => `Good food, made with care${l.city ? ` in ${l.city}` : ""}.`,
    offer: ["Dine in", "Takeout", "Ask about today's specials", "Groups & events"],
    steps: [["Call ahead", "Check today's specials or ask about a table."], ["Come by", "Find us on the map below."], ["Enjoy", "Sit down, relax and dig in."]],
    cta: "Call to order",
  },
  beauty: {
    bg: "#faf7f5", surface: "#ffffff", ink: "#211a1d", muted: "#6b5e63", accent: "#9d174d", accentInk: "#ffffff",
    heroFrom: "#2a1f24", heroTo: "#6b2141",
    headFont: "'Cormorant Garamond', Georgia, serif", bodyFont: "'Inter', system-ui, sans-serif",
    fontLink: "family=Cormorant+Garamond:wght@500;700&family=Inter:wght@400;500;600",
    tagline: (l) => `Look and feel your best${l.city ? ` in ${l.city}` : ""}.`,
    offer: ["Cuts & styling", "Color", "Treatments", "Ask about availability"],
    steps: [["Book", "Call to find a time that suits you."], ["Relax", "Sit back while we take care of you."], ["Leave happy", "Walk out feeling like yourself, only better."]],
    cta: "Call to book",
  },
  health: {
    bg: "#f5f9fb", surface: "#ffffff", ink: "#0f2533", muted: "#4d6575", accent: "#0e7490", accentInk: "#ffffff",
    heroFrom: "#0b3a4a", heroTo: "#0e7490",
    headFont: "'Plus Jakarta Sans', system-ui, sans-serif", bodyFont: "'Plus Jakarta Sans', system-ui, sans-serif",
    fontLink: "family=Plus+Jakarta+Sans:wght@400;500;700;800",
    tagline: (l) => `Friendly, trusted care${l.city ? ` for ${l.city}` : ""}.`,
    offer: ["New patients", "Check-ups", "Appointments", "Questions? Just call"],
    steps: [["Call us", "We'll find an appointment that works for you."], ["Visit", "Directions and hours are below."], ["Feel better", "Clear answers and a plan you understand."]],
    cta: "Call to book",
  },
  trades: {
    bg: "#f4f5f7", surface: "#ffffff", ink: "#0f172a", muted: "#475569", accent: "#f59e0b", accentInk: "#111827",
    heroFrom: "#0f172a", heroTo: "#1e3a5f",
    headFont: "'Archivo', system-ui, sans-serif", bodyFont: "'Inter', system-ui, sans-serif",
    fontLink: "family=Archivo:wght@700;800;900&family=Inter:wght@400;500;600",
    tagline: (l) => `Reliable work, done right${l.city ? ` across ${l.city}` : ""}.`,
    offer: ["Repairs", "Installations", "Maintenance", "Ask about a quote"],
    steps: [["Call", "Tell us what's going on."], ["Get a quote", "Clear pricing before any work starts."], ["Job done", "We fix it and leave it tidy."]],
    cta: "Call now",
  },
  professional: {
    bg: "#f7f6f3", surface: "#ffffff", ink: "#1c1917", muted: "#57534e", accent: "#1e3a8a", accentInk: "#ffffff",
    heroFrom: "#1c1917", heroTo: "#1e3a8a",
    headFont: "'Libre Caslon Text', Georgia, serif", bodyFont: "'Inter', system-ui, sans-serif",
    fontLink: "family=Libre+Caslon+Text:wght@400;700&family=Inter:wght@400;500;600",
    tagline: (l) => `Clear, practical advice${l.city ? ` in ${l.city}` : ""}.`,
    offer: ["Consultations", "Ongoing support", "Plain-English answers", "Call to discuss"],
    steps: [["Reach out", "A short call to understand your situation."], ["Meet", "We talk through your options."], ["Move forward", "A clear plan and next steps."]],
    cta: "Schedule a call",
  },
  fitness: {
    bg: "#0b0b0f", surface: "#16161d", ink: "#f4f4f5", muted: "#a1a1aa", accent: "#a3e635", accentInk: "#0b0b0f",
    heroFrom: "#0b0b0f", heroTo: "#1f2937",
    headFont: "'Oswald', Impact, sans-serif", bodyFont: "'Inter', system-ui, sans-serif",
    fontLink: "family=Oswald:wght@600;700&family=Inter:wght@400;500;600",
    tagline: (l) => `Show up. Get stronger.${l.city ? ` ${l.city}'s place to train.` : ""}`,
    offer: ["Classes", "Open gym", "Coaching", "Ask about a free visit"],
    steps: [["Call or drop in", "Ask about a first visit."], ["Train", "Find the session that fits you."], ["Keep going", "Build the habit with people who get it."]],
    cta: "Call us",
  },
  retail: {
    bg: "#fbfaf7", surface: "#ffffff", ink: "#18181b", muted: "#52525b", accent: "#0f766e", accentInk: "#ffffff",
    heroFrom: "#134e4a", heroTo: "#0f766e",
    headFont: "'DM Serif Display', Georgia, serif", bodyFont: "'DM Sans', system-ui, sans-serif",
    fontLink: "family=DM+Serif+Display&family=DM+Sans:wght@400;500;700",
    tagline: (l) => `Your neighborhood ${l.category}${l.city ? ` in ${l.city}` : ""}.`,
    offer: ["Shop in store", "Friendly advice", "Local favorite", "Call to check stock"],
    steps: [["Call", "Check we have what you need."], ["Visit", "Find us with the map below."], ["Come back", "We'll be glad to see you again."]],
    cta: "Call the shop",
  },
};

export function esc(s: unknown): string {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

const DAYS: Record<string, string> = { Mo: "Mon", Tu: "Tue", We: "Wed", Th: "Thu", Fr: "Fri", Sa: "Sat", Su: "Sun", PH: "Holidays" };

/** Turn OSM opening_hours or Google's weekday lines into display rows. */
export function hoursRows(h?: string): [string, string][] {
  if (!h) return [];
  if (h.trim() === "24/7") return [["Every day", "Open 24 hours"]];
  return h
    .split(";")
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p) => {
      const g = p.match(/^([A-Za-z]+day):\s*(.*)$/); // Google: "Monday: 9:00 AM – 5:00 PM"
      if (g) return [g[1], g[2]] as [string, string];
      const m = p.match(/^((?:Mo|Tu|We|Th|Fr|Sa|Su|PH)(?:[-,](?:Mo|Tu|We|Th|Fr|Sa|Su|PH))*)\s+(.*)$/);
      if (!m) return ["", p] as [string, string];
      const days = m[1].replace(/Mo|Tu|We|Th|Fr|Sa|Su|PH/g, (d) => DAYS[d]).replace(/-/g, "–").replace(/,/g, ", ");
      const times = m[2] === "off" ? "Closed" : m[2].replace(/-/g, "–").replace(/,/g, ", ");
      return [days, times] as [string, string];
    });
}

export function mapsUrl(l: Lead): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([l.name, l.address ?? l.city].filter(Boolean).join(", "))}`;
}

const ICON = {
  phone: '<path d="M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25 11.4 11.4 0 0 0 3.6.57 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.57a1 1 0 0 1-.25 1L6.6 10.8z"/>',
  pin: '<path d="M12 2a7 7 0 0 0-7 7c0 5.25 7 13 7 13s7-7.75 7-13a7 7 0 0 0-7-7zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5z"/>',
  clock: '<path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm1 10.4 3.2 1.9-.8 1.3L11 13V7h2v5.4z"/>',
  check: '<path d="M9 16.2 4.8 12l-1.4 1.4L9 19 21 7l-1.4-1.4z"/>',
};
const icon = (n: keyof typeof ICON, cls = "i") => `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">${ICON[n]}</svg>`;

export function previewNotice(lead: Lead, cfg: Config): string {
  const by = cfg.sender.company || cfg.sender.name || "an independent designer";
  return `Concept preview by ${by} — not the official website of ${lead.name}.`;
}

export function renderTemplateSite(lead: Lead, cfg: Config): string {
  const family = designFamily(lead.category);
  const t = THEMES[family];
  const hours = hoursRows(lead.openingHours);
  const tel = lead.phone ? `tel:${lead.phone.replace(/[^\d+]/g, "")}` : undefined;
  const maps = mapsUrl(lead);
  const desc = `${lead.name} — ${lead.category}${lead.city ? ` in ${lead.city}` : ""}. ${lead.address ? `Find us at ${lead.address}.` : ""} ${lead.phone ? `Call ${lead.phone}.` : ""}`.replace(/\s+/g, " ").trim();
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": schemaType(lead.category),
    name: lead.name,
    ...(lead.address ? { address: lead.address } : {}),
    ...(lead.phone ? { telephone: lead.phone } : {}),
    ...(lead.lat && lead.lon ? { geo: { "@type": "GeoCoordinates", latitude: lead.lat, longitude: lead.lon } } : {}),
    ...(lead.openingHours && !/day:/.test(lead.openingHours) ? { openingHours: lead.openingHours } : {}),
  };
  const initials = lead.name.split(/\s+/).filter((w) => /[A-Za-z0-9]/.test(w[0] ?? "")).slice(0, 2).map((w) => w[0].toUpperCase()).join("");

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>${esc(lead.name)}${lead.city ? ` | ${esc(cap(lead.category))} in ${esc(lead.city)}` : ""}</title>
<meta name="description" content="${esc(desc)}">
<meta property="og:title" content="${esc(lead.name)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:type" content="website">
<meta name="theme-color" content="${t.heroFrom}">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?${t.fontLink}&display=swap">
<script type="application/ld+json">${JSON.stringify(jsonLd).replace(/</g, "\\u003c")}</script>
<style>
:root{--bg:${t.bg};--surface:${t.surface};--ink:${t.ink};--muted:${t.muted};--accent:${t.accent};--accent-ink:${t.accentInk};--hero-a:${t.heroFrom};--hero-b:${t.heroTo};--head:${t.headFont};--body:${t.bodyFont};--r:18px;--max:1120px}
*{box-sizing:border-box}html{scroll-behavior:smooth}body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.6 var(--body);-webkit-font-smoothing:antialiased;padding-bottom:76px}
a{color:inherit}img,svg{display:block}.wrap{max-width:var(--max);margin:0 auto;padding:0 20px}
h1,h2,h3{font-family:var(--head);line-height:1.08;margin:0 0 .4em;letter-spacing:-.01em}
h1{font-size:clamp(2.4rem,6.5vw,4.6rem)}h2{font-size:clamp(1.8rem,3.6vw,2.6rem)}h3{font-size:1.2rem}
.i{width:20px;height:20px;flex:none}
:focus-visible{outline:3px solid var(--accent);outline-offset:3px;border-radius:6px}
.skip{position:absolute;left:-999px}.skip:focus{left:12px;top:12px;background:#fff;color:#000;padding:8px 12px;z-index:9}
header.top{position:absolute;inset:0 0 auto;z-index:3}
header.top .wrap{display:flex;align-items:center;justify-content:space-between;height:76px;color:#fff}
.brand{display:flex;align-items:center;gap:12px;font-weight:700;text-decoration:none;font-family:var(--head);font-size:1.15rem}
.mark{width:40px;height:40px;border-radius:12px;display:grid;place-items:center;background:var(--accent);color:var(--accent-ink);font:800 .95rem var(--body)}
.top nav a{color:#fff;text-decoration:none;opacity:.85;margin-left:22px;font-weight:500}.top nav a:hover{opacity:1}
@media(max-width:720px){.top nav{display:none}}
.hero{position:relative;color:#fff;background:linear-gradient(135deg,var(--hero-a),var(--hero-b));overflow:hidden;padding:150px 0 110px}
.hero:before{content:"";position:absolute;inset:0;background:radial-gradient(60% 80% at 85% 20%,rgba(255,255,255,.16),transparent 60%),radial-gradient(40% 60% at 10% 100%,rgba(0,0,0,.35),transparent 70%)}
.hero svg.pattern{position:absolute;right:-60px;top:40px;width:520px;height:520px;opacity:.12}
.hero .wrap{position:relative}.eyebrow{display:inline-flex;gap:8px;align-items:center;font-weight:600;font-size:.85rem;letter-spacing:.08em;text-transform:uppercase;background:rgba(255,255,255,.12);border:1px solid rgba(255,255,255,.2);padding:7px 14px;border-radius:99px;margin-bottom:22px}
.lede{font-size:clamp(1.1rem,2.2vw,1.35rem);max-width:36ch;opacity:.9;margin:0 0 32px}
.btns{display:flex;flex-wrap:wrap;gap:12px}
.btn{display:inline-flex;align-items:center;gap:10px;padding:15px 24px;border-radius:999px;font-weight:600;text-decoration:none;transition:transform .15s ease,box-shadow .15s ease}
.btn:hover{transform:translateY(-2px)}.btn-primary{background:var(--accent);color:var(--accent-ink);box-shadow:0 10px 30px -10px var(--accent)}
.btn-ghost{background:rgba(255,255,255,.1);color:#fff;border:1px solid rgba(255,255,255,.35)}
.facts{display:flex;flex-wrap:wrap;gap:18px 28px;margin-top:40px;font-size:.95rem;opacity:.9}.facts span{display:flex;gap:8px;align-items:center}
section{padding:88px 0}.kicker{color:var(--accent);font-weight:700;letter-spacing:.1em;text-transform:uppercase;font-size:.8rem;margin-bottom:10px}
.lead-p{color:var(--muted);max-width:60ch;font-size:1.1rem}
.grid{display:grid;gap:18px;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));margin-top:36px}
.card{background:var(--surface);border-radius:var(--r);padding:26px;box-shadow:0 1px 0 rgba(0,0,0,.04),0 12px 32px -18px rgba(0,0,0,.25);border:1px solid rgba(127,127,127,.12)}
.card .dot{width:42px;height:42px;border-radius:12px;display:grid;place-items:center;background:color-mix(in srgb,var(--accent) 14%,transparent);color:var(--accent);margin-bottom:14px}
.steps{counter-reset:s}.steps .card h3:before{counter-increment:s;content:"0" counter(s);display:block;font:800 .85rem var(--body);color:var(--accent);margin-bottom:8px;letter-spacing:.1em}
.split{display:grid;gap:22px;grid-template-columns:1fr 1fr}@media(max-width:820px){.split{grid-template-columns:1fr}}
table.hours{width:100%;border-collapse:collapse}table.hours td{padding:11px 0;border-bottom:1px solid rgba(127,127,127,.18)}table.hours td:last-child{text-align:right;font-weight:600}
.map{display:block;min-height:260px;border-radius:var(--r);text-decoration:none;color:#fff;position:relative;overflow:hidden;background:linear-gradient(135deg,var(--hero-b),var(--hero-a))}
.map svg.grid-bg{position:absolute;inset:0;width:100%;height:100%;opacity:.18}.map .pinbox{position:absolute;inset:0;display:grid;place-items:center;text-align:center;padding:24px}
.map .pinbox svg{width:46px;height:46px;margin:0 auto 10px;color:var(--accent)}
details{background:var(--surface);border-radius:14px;padding:18px 22px;margin-top:12px;border:1px solid rgba(127,127,127,.14)}summary{cursor:pointer;font-weight:600}
.cta-band{background:linear-gradient(135deg,var(--hero-a),var(--hero-b));color:#fff;border-radius:28px;padding:56px 32px;text-align:center}
footer{padding:40px 0 30px;color:var(--muted);font-size:.92rem}footer .wrap{display:flex;flex-wrap:wrap;gap:12px;justify-content:space-between}
.notice{font-size:.75rem;opacity:.7;text-align:center;margin-top:18px}
.bar{position:fixed;left:0;right:0;bottom:0;display:none;gap:10px;padding:12px;background:color-mix(in srgb,var(--surface) 92%,transparent);backdrop-filter:blur(12px);border-top:1px solid rgba(127,127,127,.2);z-index:5}
.bar .btn{flex:1;justify-content:center;padding:13px}.bar .btn-ghost{color:var(--ink);border-color:rgba(127,127,127,.35);background:transparent}
@media(max-width:720px){.bar{display:flex}section{padding:64px 0}.hero{padding:120px 0 80px}}
@media(min-width:721px){body{padding-bottom:0}}
.reveal{opacity:0;transform:translateY(14px);transition:opacity .6s ease,transform .6s ease}.reveal.in{opacity:1;transform:none}
@media(prefers-reduced-motion:reduce){*{transition:none!important;scroll-behavior:auto!important}.reveal{opacity:1;transform:none}}
</style>
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<header class="top"><div class="wrap">
  <a class="brand" href="#top"><span class="mark" aria-hidden="true">${esc(initials || "★")}</span>${esc(lead.name)}</a>
  <nav aria-label="Main"><a href="#about">About</a>${hours.length ? '<a href="#hours">Hours</a>' : ""}<a href="#visit">Visit</a>${tel ? `<a href="${tel}">${esc(lead.phone)}</a>` : ""}</nav>
</div></header>
<main id="main">
<section class="hero" id="top">
  <svg class="pattern" viewBox="0 0 200 200" aria-hidden="true"><defs><pattern id="p" width="20" height="20" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="2" fill="#fff"/></pattern></defs><circle cx="100" cy="100" r="98" fill="url(#p)"/></svg>
  <div class="wrap">
    <span class="eyebrow">${icon("pin")}${esc(cap(lead.category))}${lead.city ? ` · ${esc(lead.city)}` : ""}</span>
    <h1>${esc(lead.name)}</h1>
    <p class="lede">${esc(t.tagline(lead))}</p>
    <div class="btns">
      ${tel ? `<a class="btn btn-primary" href="${tel}">${icon("phone")}${esc(t.cta)}</a>` : ""}
      <a class="btn btn-ghost" href="${esc(maps)}" target="_blank" rel="noopener">${icon("pin")}Get directions</a>
    </div>
    <div class="facts">
      ${lead.address ? `<span>${icon("pin")}${esc(lead.address)}</span>` : ""}
      ${hours[0] ? `<span>${icon("clock")}${esc(hours[0][0])} ${esc(hours[0][1])}</span>` : ""}
      ${lead.rating ? `<span>★ ${esc(lead.rating)} (${esc(lead.reviewCount ?? 0)} reviews on ${esc(lead.sourceAttribution)})</span>` : ""}
    </div>
  </div>
</section>

<section id="about"><div class="wrap">
  <div class="kicker">What we do</div>
  <h2>${esc(lead.name)}${lead.city ? ` in ${esc(lead.city)}` : ""}</h2>
  <p class="lead-p">A local ${esc(lead.category)}${lead.city ? ` serving ${esc(lead.city)}` : ""}. Have a question? The quickest way to reach us is a phone call${lead.phone ? ` — ${esc(lead.phone)}` : ""}.</p>
  <div class="grid">
    ${t.offer.map((o) => `<div class="card reveal"><div class="dot">${icon("check")}</div><h3>${esc(o)}</h3></div>`).join("\n    ")}
  </div>
</div></section>

<section style="padding-top:0"><div class="wrap">
  <div class="kicker">How it works</div>
  <h2>Simple from start to finish</h2>
  <div class="grid steps">
    ${t.steps.map(([h, p]) => `<div class="card reveal"><h3>${esc(h)}</h3><p class="lead-p" style="font-size:1rem;margin:0">${esc(p)}</p></div>`).join("\n    ")}
  </div>
</div></section>

<section id="visit" style="padding-top:0"><div class="wrap split">
  <div class="card" id="hours">
    <div class="kicker">${hours.length ? "Opening hours" : "Visit us"}</div>
    <h2 style="font-size:1.9rem">${hours.length ? "When we're open" : "Come and see us"}</h2>
    ${hours.length ? `<table class="hours"><tbody>${hours.map(([d, h]) => `<tr><td>${esc(d)}</td><td>${esc(h)}</td></tr>`).join("")}</tbody></table>` : `<p class="lead-p">Call ahead to check today's hours.</p>`}
    ${lead.address ? `<p style="margin-top:22px;display:flex;gap:10px">${icon("pin")}<span>${esc(lead.address)}</span></p>` : ""}
    ${tel ? `<p style="display:flex;gap:10px">${icon("phone")}<a href="${tel}">${esc(lead.phone)}</a></p>` : ""}
  </div>
  <a class="map" href="${esc(maps)}" target="_blank" rel="noopener" aria-label="Open ${esc(lead.name)} in Google Maps">
    <svg class="grid-bg" aria-hidden="true"><defs><pattern id="g" width="32" height="32" patternUnits="userSpaceOnUse"><path d="M32 0H0v32" fill="none" stroke="#fff" stroke-width="1"/></pattern></defs><rect width="100%" height="100%" fill="url(#g)"/></svg>
    <span class="pinbox"><span>${icon("pin")}<strong style="font-size:1.2rem">Get directions</strong><br><span style="opacity:.85">${esc(lead.address ?? lead.city ?? "Open in Maps")}</span></span></span>
  </a>
</div></section>

<section style="padding-top:0"><div class="wrap">
  <div class="kicker">Questions</div>
  <h2>Good to know</h2>
  <details><summary>How do I get in touch?</summary><p>${lead.phone ? `Call us on <a href="${tel}">${esc(lead.phone)}</a>.` : "Stop by during opening hours."} We're happy to help.</p></details>
  <details><summary>Where are you?</summary><p>${lead.address ? `${esc(lead.address)}. ` : ""}<a href="${esc(maps)}" target="_blank" rel="noopener">Open in Google Maps</a>.</p></details>
  <details><summary>When are you open?</summary><p>${hours.length ? hours.map(([d, h]) => `${esc(d)} ${esc(h)}`).join(" · ") : "Please call ahead to check today's hours."}</p></details>
</div></section>

<section style="padding-top:0"><div class="wrap"><div class="cta-band">
  <h2>Ready when you are</h2>
  <p class="lead-p" style="color:#fff;opacity:.85;margin:0 auto 26px">${esc(t.tagline(lead))}</p>
  <div class="btns" style="justify-content:center">${tel ? `<a class="btn btn-primary" href="${tel}">${icon("phone")}${esc(lead.phone)}</a>` : ""}<a class="btn btn-ghost" href="${esc(maps)}" target="_blank" rel="noopener">${icon("pin")}Directions</a></div>
</div></div></section>
</main>
<footer><div class="wrap"><span>© ${new Date().getFullYear()} ${esc(lead.name)}</span><span>${esc(lead.address ?? "")}</span></div>
<p class="notice" data-upsite-notice>${esc(previewNotice(lead, cfg))}</p></footer>
<nav class="bar" aria-label="Quick actions">${tel ? `<a class="btn btn-primary" href="${tel}">${icon("phone")}Call</a>` : ""}<a class="btn btn-ghost" href="${esc(maps)}" target="_blank" rel="noopener">${icon("pin")}Directions</a></nav>
<script>
(function(){var els=document.querySelectorAll('.reveal');if(!('IntersectionObserver' in window)){els.forEach(function(e){e.classList.add('in')});return}
var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}})},{threshold:.15});els.forEach(function(e){io.observe(e)})})();
</script>
</body>
</html>
`;
}

function cap(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function schemaType(category: string): string {
  const c = category.toLowerCase();
  const map: [RegExp, string][] = [
    [/restaurant/, "Restaurant"], [/caf|coffee/, "CafeOrCoffeeShop"], [/bakery/, "Bakery"], [/\bbar\b|\bpub\b/, "BarOrPub"],
    [/dent/, "Dentist"], [/vet/, "VeterinaryCare"], [/doctor|medical/, "MedicalClinic"], [/plumb/, "Plumber"],
    [/electric/, "Electrician"], [/hvac|heating/, "HVACBusiness"], [/roof/, "RoofingContractor"], [/locksmith/, "Locksmith"],
    [/auto|car repair/, "AutoRepair"], [/salon|hair|barber/, "HairSalon"], [/nail/, "NailSalon"], [/spa|beauty/, "BeautySalon"],
    [/florist/, "Florist"], [/gym|fitness|yoga/, "ExerciseGym"], [/law/, "LegalService"], [/account/, "AccountingService"],
    [/real estate/, "RealEstateAgent"], [/hardware/, "HardwareStore"], [/clothes|boutique/, "ClothingStore"], [/jewel/, "JewelryStore"],
    [/bike/, "BikeStore"], [/tattoo/, "TattooParlor"], [/dry clean|laundry/, "DryCleaningOrLaundry"],
  ];
  return map.find(([re]) => re.test(c))?.[1] ?? "LocalBusiness";
}
