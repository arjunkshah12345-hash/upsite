import type { Audit, Issue, Lead } from "../types.js";
import { FetchError, TLS_ERROR_CODES, fetchText } from "../util/http.js";
import { isAllowed } from "./robots.js";

const SOCIAL_HOSTS = /(^|\.)(facebook\.com|fb\.com|instagram\.com|yelp\.[a-z.]+|linktr\.ee|tiktok\.com|twitter\.com|x\.com|nextdoor\.com|google\.com|business\.site|g\.page|tripadvisor\.[a-z.]+)$/i;

const PARKED = [
  /domain (is|may be) for sale/i,
  /buy this domain/i,
  /this domain (has been|is) (registered|parked)/i,
  /sedoparking|parkingcrew|bodis\.com|dan\.com\/buy-domain|afternic/i,
  /future home of/i,
  /\b(website|site) (is )?(coming soon|under construction)\b/i,
  /<title>\s*(coming soon|under construction|parked)/i,
  /account (has been )?suspended/i,
];

export const ISSUE_DEFS = {
  "no-website": { severity: "high", weight: 100, label: "No website" },
  "social-only": { severity: "high", weight: 85, label: "Only a social or directory page" },
  parked: { severity: "high", weight: 90, label: "Placeholder or parked page" },
  unreachable: { severity: "high", weight: 90, label: "Website doesn't load" },
  "http-error": { severity: "high", weight: 80, label: "Website returns an error" },
  "ssl-invalid": { severity: "high", weight: 35, label: "Broken security certificate" },
  "no-https": { severity: "high", weight: 25, label: "Not secure (no HTTPS)" },
  "no-viewport": { severity: "high", weight: 30, label: "Not mobile-friendly" },
  "old-tech": { severity: "medium", weight: 20, label: "Built with outdated technology" },
  outdated: { severity: "medium", weight: 12, label: "Looks unmaintained" },
  slow: { severity: "medium", weight: 15, label: "Slow to load" },
  "low-pagespeed": { severity: "medium", weight: 15, label: "Poor mobile performance score" },
  "no-title": { severity: "low", weight: 6, label: "Missing page title" },
  "no-description": { severity: "low", weight: 4, label: "Missing search description" },
  "no-tel": { severity: "low", weight: 6, label: "No tap-to-call link" },
  "no-contact": { severity: "low", weight: 6, label: "No contact form or booking" },
  "no-schema": { severity: "low", weight: 4, label: "No local business data for search engines" },
} as const;

export type IssueId = keyof typeof ISSUE_DEFS;

function issue(id: IssueId, detail: string, pitch: string): Issue {
  const d = ISSUE_DEFS[id];
  return { id, severity: d.severity, weight: d.weight, label: d.label, detail, pitch };
}

/** Pure HTML checks — exported for testing. */
export function analyzeHtml(html: string, nowYear = new Date().getFullYear()) {
  const lower = html.toLowerCase();
  const title = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]?.replace(/\s+/g, " ").trim();
  const metaDescription = html.match(/<meta[^>]+name=["']description["'][^>]*content=["']([^"']*)["']/i)?.[1]?.trim();
  const hasViewport = /<meta[^>]+name=["']viewport["'][^>]*width=device-width/i.test(html) || /<meta[^>]+content=["'][^"']*width=device-width[^"']*["'][^>]*name=["']viewport["']/i.test(html);
  const years = [...html.matchAll(/(?:©|&copy;|&#169;|copyright)\s*(?:\d{4}\s*(?:-|–|&ndash;)\s*)?(\d{4})/gi)].map((m) => Number(m[1])).filter((y) => y > 1990 && y <= nowYear);
  const copyrightYear = years.length ? Math.max(...years) : undefined;
  const oldTech: string[] = [];
  if (/<font[\s>]/i.test(html)) oldTech.push("<font> tags");
  if (/<center[\s>]/i.test(html)) oldTech.push("<center> tags");
  if (/<frameset|<frame[\s>]/i.test(html)) oldTech.push("frames");
  if (/<marquee/i.test(html)) oldTech.push("<marquee>");
  if (/\.swf\b|shockwave-flash|<embed[^>]+flash/i.test(html)) oldTech.push("Flash");
  if (/jquery[-.]?1\.\d+(\.\d+)?(\.min)?\.js|jquery\/1\.\d/i.test(html)) oldTech.push("jQuery 1.x");
  if (/name=["']generator["'][^>]*(frontpage|golive|dreamweaver|iweb|publisher)/i.test(html)) oldTech.push("old site generator");
  if (/\sbgcolor=|<table[^>]+width=["']?\d{3,4}["']?/i.test(html) && (lower.match(/<table/g)?.length ?? 0) >= 3) oldTech.push("table-based layout");
  const hasTelLink = /href=["']tel:/i.test(html);
  const hasContactPath = /<form[\s>]/i.test(html) || /(calendly|acuityscheduling|squareup\.com\/appointments|booksy|vagaro|opentable|resy|toasttab|setmore|fresha|mindbodyonline|schedulicity|housecallpro|jobber)/i.test(html) || /href=["'][^"']*(contact|book|appointment|reserv|quote)/i.test(html);
  const hasStructuredData = /application\/ld\+json/i.test(html) && /(LocalBusiness|Restaurant|Store|Dentist|Plumber|Electrician|HairSalon|AutoRepair|Organization|HomeAndConstructionBusiness|MedicalBusiness|FoodEstablishment)/i.test(html);
  const parked = PARKED.some((re) => re.test(html)) && html.length < 60_000;
  const emails = new Set<string>();
  for (const m of html.matchAll(/mailto:([^"'?\s>]+)/gi)) emails.add(decodeURIComponent(m[1]).toLowerCase());
  for (const m of html.matchAll(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi)) emails.add(m[0].toLowerCase());
  const emailsFound = [...emails].filter((e) => !/\.(png|jpe?g|gif|webp|svg)$/.test(e) && !/(example\.com|sentry|wixpress|godaddy|domain\.com|yourdomain|email\.com)$/.test(e)).slice(0, 5);
  return { title, metaDescription, hasViewport, copyrightYear, oldTech, hasTelLink, hasContactPath, hasStructuredData, parked, emailsFound };
}

export function gradeFor(score: number): Audit["grade"] {
  return score >= 70 ? "hot" : score >= 40 ? "warm" : "cold";
}

export function finish(a: Omit<Audit, "score" | "grade">): Audit {
  const score = Math.min(100, a.issues.reduce((s, i) => s + i.weight, 0));
  a.issues.sort((x, y) => y.weight - x.weight);
  return { ...a, score, grade: gradeFor(score) };
}

async function pagespeed(url: string): Promise<number | undefined> {
  const key = process.env.PAGESPEED_API_KEY ? `&key=${process.env.PAGESPEED_API_KEY}` : "";
  try {
    const r = await fetchText(
      `https://www.googleapis.com/pagespeedonline/v5/runPagespeed?strategy=mobile&category=performance&url=${encodeURIComponent(url)}${key}`,
      { timeoutMs: 90_000, headers: { accept: "application/json" } },
    );
    if (!r.ok) return undefined;
    const s = JSON.parse(r.text)?.lighthouseResult?.categories?.performance?.score;
    return typeof s === "number" ? Math.round(s * 100) : undefined;
  } catch {
    return undefined;
  }
}

/**
 * Look at a business's current web presence: one robots.txt request and one homepage
 * request (plus one HTTPS probe when the site is plain HTTP). Never crawls.
 */
export async function auditLead(
  lead: Pick<Lead, "website" | "phone" | "category" | "name">,
  opts: { respectRobots?: boolean; pagespeed?: boolean; timeoutMs?: number; nowYear?: number } = {},
): Promise<Audit> {
  const base: Omit<Audit, "score" | "grade"> = { checkedAt: new Date().toISOString(), reachable: false, oldTech: [], emailsFound: [], issues: [] };
  const timeoutMs = opts.timeoutMs ?? 15000;

  if (!lead.website) {
    base.issues.push(issue("no-website", "No website on the listing.", `${lead.name} doesn't have a website, so people searching for a ${lead.category} nearby only find the bare listing`));
    return finish(base);
  }

  let url: URL;
  try {
    url = new URL(lead.website);
  } catch {
    base.url = lead.website;
    base.issues.push(issue("unreachable", "The listed website address isn't valid.", `the website address on your listing (${lead.website}) doesn't work`));
    return finish(base);
  }
  base.url = url.toString();

  if (SOCIAL_HOSTS.test(url.hostname)) {
    base.reachable = true;
    base.issues.push(issue("social-only", `Listing points to ${url.hostname}.`, `your listing links to a ${prettyHost(url.hostname)} page instead of a site of your own`));
    return finish(base);
  }

  if (opts.respectRobots !== false) {
    try {
      const r = await fetchText(`${url.origin}/robots.txt`, { timeoutMs: Math.min(timeoutMs, 8000), maxBytes: 200_000 });
      if (r.ok && !isAllowed(r.text, url.pathname || "/")) {
        base.robotsBlocked = true;
        base.reachable = true;
        return finish(base); // We respect it and skip the homepage check.
      }
    } catch {
      /* robots.txt missing or unreachable: carry on */
    }
  }

  let res;
  try {
    res = await fetchText(url.toString(), { timeoutMs });
  } catch (e) {
    const code = e instanceof FetchError ? e.code : undefined;
    if (code && TLS_ERROR_CODES.has(code)) {
      base.sslValid = false;
      base.issues.push(issue("ssl-invalid", `TLS error: ${code}.`, "visitors get a browser security warning before your site even loads"));
      // Try plain HTTP so we can still look at the page.
      try {
        const httpUrl = new URL(url.toString());
        httpUrl.protocol = "http:";
        res = await fetchText(httpUrl.toString(), { timeoutMs });
      } catch {
        return finish(base);
      }
    } else {
      base.issues.push(issue("unreachable", `Couldn't load: ${code ?? (e as Error).message}.`, `${url.hostname} didn't load when I tried it`));
      return finish(base);
    }
  }

  base.reachable = true;
  base.httpStatus = res.status;
  base.finalUrl = res.url;
  base.responseMs = res.ms;
  base.htmlBytes = res.bytes;
  if (res.status >= 400) {
    base.issues.push(issue("http-error", `HTTP ${res.status}.`, `${url.hostname} shows an error page (HTTP ${res.status}) instead of your site`));
    return finish(base);
  }

  const final = new URL(res.url);
  if (SOCIAL_HOSTS.test(final.hostname)) {
    base.issues.push(issue("social-only", `Redirects to ${final.hostname}.`, `your website forwards to a ${prettyHost(final.hostname)} page`));
    return finish(base);
  }

  const h = analyzeHtml(res.text, opts.nowYear);
  Object.assign(base, {
    title: h.title,
    metaDescription: h.metaDescription,
    hasViewport: h.hasViewport,
    copyrightYear: h.copyrightYear,
    oldTech: h.oldTech,
    hasTelLink: h.hasTelLink,
    hasContactPath: h.hasContactPath,
    hasStructuredData: h.hasStructuredData,
    parked: h.parked,
    emailsFound: h.emailsFound,
  });

  if (h.parked) {
    base.issues.push(issue("parked", "Page looks like a placeholder or parked domain.", `${final.hostname} shows a placeholder page instead of your business`));
    return finish(base);
  }
  base.https = final.protocol === "https:";
  if (!base.https && base.sslValid !== false) {
    // Is HTTPS available but just not enforced, or missing entirely?
    try {
      const probe = new URL(final.toString());
      probe.protocol = "https:";
      await fetchText(probe.toString(), { timeoutMs: Math.min(timeoutMs, 8000), maxBytes: 1000 });
      base.sslValid = true;
    } catch (e) {
      const code = e instanceof FetchError ? e.code : undefined;
      if (code && TLS_ERROR_CODES.has(code)) base.sslValid = false;
    }
    base.issues.push(issue("no-https", "Served over plain HTTP.", `Chrome shows "Not secure" next to your web address`));
  }
  if (!h.hasViewport)
    base.issues.push(issue("no-viewport", "No responsive viewport tag.", "on a phone the site shows up as a tiny desktop page you have to pinch and zoom"));
  if (h.oldTech.length)
    base.issues.push(issue("old-tech", h.oldTech.join(", "), "the site is built on technology from the early 2000s, so it looks dated next to competitors"));
  const nowYear = opts.nowYear ?? new Date().getFullYear();
  if (h.copyrightYear && nowYear - h.copyrightYear >= 3)
    base.issues.push(issue("outdated", `Footer says © ${h.copyrightYear}.`, `the footer still says © ${h.copyrightYear}, which makes visitors wonder if you're still open`));
  if (res.ms > 3000) base.issues.push(issue("slow", `Homepage took ${(res.ms / 1000).toFixed(1)}s.`, `the homepage took about ${Math.round(res.ms / 1000)} seconds to load for me`));
  if (!h.title) base.issues.push(issue("no-title", "No <title>.", "the page has no title, so search results show a blank or generic name"));
  if (!h.metaDescription) base.issues.push(issue("no-description", "No meta description.", "Google has no description to show under your name"));
  if (lead.phone && !h.hasTelLink) base.issues.push(issue("no-tel", "Phone number isn't tappable.", "people on phones can't tap your number to call"));
  if (!h.hasContactPath) base.issues.push(issue("no-contact", "No form, booking or contact link found.", "there's no quick way to book or send a message from the site"));
  if (!h.hasStructuredData) base.issues.push(issue("no-schema", "No LocalBusiness schema.", "search engines don't get your hours and address in the format they prefer"));

  if (opts.pagespeed) {
    base.pagespeedScore = await pagespeed(final.toString());
    if (base.pagespeedScore !== undefined && base.pagespeedScore < 50)
      base.issues.push(issue("low-pagespeed", `Google PageSpeed mobile score ${base.pagespeedScore}/100.`, `Google's own speed test gives the site ${base.pagespeedScore} out of 100 on mobile`));
  }
  return finish(base);
}

function prettyHost(h: string) {
  const m = h.replace(/^www\./, "").split(".")[0];
  return m === "fb" ? "Facebook" : m.charAt(0).toUpperCase() + m.slice(1);
}
