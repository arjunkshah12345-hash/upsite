import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import type { Config } from "../config.js";
import type { EmailDraft, Issue, Lead } from "../types.js";
import { resolveAgent, runAgent } from "../generate/agents.js";

export function draftHash(d: Pick<EmailDraft, "to" | "subject" | "body">): string {
  return crypto.createHash("sha256").update(`${d.to}\n${d.subject}\n${d.body}`).digest("hex");
}

export function previewLink(lead: Lead, cfg: Config): string | undefined {
  if (lead.site?.publicUrl) return lead.site.publicUrl;
  const base = cfg.outreach.previewBaseUrl?.trim();
  if (base && lead.site) return `${base.replace(/\/+$/, "")}/${lead.id}/`;
  return undefined;
}

function host(u?: string) {
  try {
    const h = u ? new URL(u).hostname.replace(/^www\./, "") : undefined;
    return h && !/^(localhost|127\.|\[::1\])/.test(h) ? h : undefined;
  } catch {
    return undefined;
  }
}

function cap(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

type Angle = "none" | "social" | "broken" | "security" | "mobile" | "dated";

function angleFor(primary?: Issue): Angle {
  switch (primary?.id) {
    case "no-website":
      return "none";
    case "social-only":
      return "social";
    case "unreachable":
    case "parked":
    case "http-error":
      return "broken";
    case "ssl-invalid":
    case "no-https":
      return "security";
    case "no-viewport":
      return "mobile";
    default:
      return "dated";
  }
}

export function subjectsFor(lead: Lead): string[] {
  const n = lead.name;
  const d = host(lead.audit?.finalUrl ?? lead.website) ?? n;
  switch (angleFor(lead.audit?.issues[0])) {
    case "none":
      return [`a website for ${n}`, `made ${n} a website`, `${n} isn't online yet`];
    case "social":
      return [`a real website for ${n}`, `${n}, beyond ${lead.website?.includes("facebook") ? "Facebook" : "the listing"}`, `made ${n} a website`];
    case "broken": {
      const id = lead.audit?.issues[0]?.id;
      const what = id === "parked" ? "shows a placeholder page" : id === "http-error" ? "shows an error page" : "isn't loading";
      return [`${d === n ? "your website" : d} ${what}`, `quick heads-up about ${d === n ? "your website" : d}`, `a working site for ${n}`];
    }
    case "security":
      return [`"Not secure" warning on ${d}`, `quick fix for ${d}`, `a new site for ${n}`];
    case "mobile":
      return [`${n}'s site on phones`, `${d} on mobile`, `a phone-friendly site for ${n}`];
    default:
      return [`a fresh homepage for ${n}`, `new look for ${d}?`, `idea for ${n}'s website`];
  }
}

/** The compliance footer is always added by code, never by a model. */
export function complianceFooter(lead: Lead, cfg: Config): string {
  const who = cfg.sender.company || cfg.sender.name;
  const unsub = cfg.outreach.unsubscribeUrl?.trim();
  return [
    "--",
    `${who} · ${cfg.sender.physicalAddress}`,
    `This is a one-time message about a website for ${lead.name}. Not interested? Reply "unsubscribe" and you won't hear from me again.${unsub ? ` Or unsubscribe here: ${unsub}` : ""}`,
  ].join("\n");
}

export function signature(cfg: Config): string {
  return [cfg.sender.name, cfg.sender.company, cfg.sender.phone, cfg.sender.website].filter((x) => x && x.trim()).join("\n");
}

/** Deterministic, short, specific outreach email. Built from what we actually observed. */
export function composeTemplateEmail(lead: Lead, cfg: Config, hasScreenshot: boolean): Pick<EmailDraft, "subject" | "subjectAlternatives" | "body"> {
  const primary = lead.audit?.issues[0];
  const angle = angleFor(primary);
  const link = previewLink(lead, cfg);
  const where = lead.city ? ` in ${lead.city}` : "";
  const cat = lead.category;

  const d = host(lead.audit?.finalUrl ?? lead.website) ?? "your website";

  const looking = `I was looking for a ${cat}${where}`;
  const opener: Record<Angle, string> = {
    none: `${looking} and found ${lead.name} on the map, but no website, so anyone who searches for you only gets the bare listing.`,
    social: `${looking} and noticed ${primary?.pitch ?? "your listing doesn't link to a site of your own"}. That works, but it's easy to lose people who want your hours, directions and a way to call in one tap.`,
    broken:
      primary?.id === "parked"
        ? `${looking} and went to ${d}, but it only shows a placeholder page, not your business.`
        : primary?.id === "http-error"
          ? `${looking} and went to ${d}, but it shows an error page (HTTP ${lead.audit?.httpStatus}) instead of your site.`
          : `${looking} and tried to open ${d}, but it didn't load. Anyone clicking through from Google sees the same thing.`,
    security:
      primary?.id === "ssl-invalid"
        ? `${looking} and opened ${d}, but the browser showed a security warning before the page would load. A lot of people hit back at that point.`
        : `${looking} and opened ${d}. Chrome shows "Not secure" next to the address, and a lot of people hit back when they see that.`,
    mobile: `${looking} on my phone and opened ${d}. It loads as a tiny desktop page you have to pinch and zoom to read.`,
    dated: `I came across ${lead.name} while looking for a ${cat}${where} and had a look at your website. ${cap(primary?.pitch ?? "it could use a refresh")}.`,
  };

  const show = link
    ? `Rather than just point that out, I designed a new homepage for you. You can see it here:\n${link}`
    : hasScreenshot
      ? "Rather than just point that out, I designed a new homepage for you — there's a screenshot attached."
      : "Rather than just point that out, I designed a new homepage for you, and I'd be glad to send you the link.";

  const offer = `It works well on phones, has tap-to-call, your hours and directions up front, and it loads fast. If you like it, I can get it live on your own domain ${cfg.offer.turnaround?.trim() || "this week"}${cfg.offer.price?.trim() ? ` for ${cfg.offer.price.trim()}` : ""}, with any changes you want.`;

  const cta = link || hasScreenshot ? `Would you like it? Just reply "yes" and I'll send the next steps.` : `Want me to send it over? Just reply "yes".`;

  const body = [`Hi ${lead.name.replace(/^the\s+/i, "")} team,`, opener[angle], show, offer, cta, `Thanks,\n${signature(cfg) || "[your name]"}`, complianceFooter(lead, cfg)].join("\n\n");
  const subjects = subjectsFor(lead);
  return { subject: subjects[0], subjectAlternatives: subjects.slice(1), body };
}

const SPAMMY = /\b(free!+|100% free|act now|limited time|guarantee[ds]?|risk[- ]free|no obligation|click here|buy now|urgent|winner|cash|\$\$\$|#1|best price|once in a lifetime)\b/i;

export function lintEmail(d: Pick<EmailDraft, "to" | "subject" | "body">, lead: Lead, cfg: Config): string[] {
  const w: string[] = [];
  if (!d.to) w.push("No recipient yet. Add an email address you found on their listing or website.");
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.to)) w.push("Recipient doesn't look like an email address.");
  if (/^\s*(re|fwd?|fw)\s*:/i.test(d.subject)) w.push('Subject starts with "Re:" or "Fwd:" — that implies a conversation that never happened (deceptive under CAN-SPAM).');
  if (/(following up|as discussed|per our conversation|your invoice|your order|account (suspended|locked))/i.test(d.subject)) w.push("Subject implies an existing relationship or transaction. Keep it honest.");
  if (d.subject.length > 60) w.push("Subject is long; under 50 characters reads better on phones.");
  if (SPAMMY.test(d.subject) || SPAMMY.test(d.body)) w.push("Contains spam-trigger phrases; rephrase to keep out of spam folders.");
  if ((d.subject.match(/!/g)?.length ?? 0) > 0) w.push("Exclamation marks in the subject hurt deliverability.");
  if (/\b[A-Z]{5,}\b/.test(d.subject)) w.push("ALL CAPS words in the subject look spammy.");
  const links = d.body.match(/https?:\/\/\S+/g) ?? [];
  if (links.length > 2) w.push(`${links.length} links — keep it to one or two.`);
  const words = d.body.split(/\s+/).length;
  if (words > 200) w.push(`${words} words — shorter emails get more replies (aim for under 150).`);
  if (/\[\[|\{\{|\[your name\]|lorem ipsum/i.test(d.body)) w.push("Has unfilled placeholders.");
  if (!cfg.sender.physicalAddress.trim() || !d.body.includes(cfg.sender.physicalAddress.trim())) w.push("Missing your postal address (required in commercial email).");
  if (!/unsubscribe/i.test(d.body)) w.push("Missing an unsubscribe line (required).");
  if (lead.emailSource === undefined && d.to) w.push("Where did this address come from? Only use addresses the business published.");
  return w;
}

export async function draftEmail(lead: Lead, cfg: Config, opts: { writer?: string; logDir?: string } = {}): Promise<Lead> {
  const writer = opts.writer ?? "template";
  const hasShot = !!lead.site?.screenshot && fs.existsSync(lead.site.screenshot);
  let content = composeTemplateEmail(lead, cfg, hasShot);
  if (writer !== "template") content = await agentWrittenEmail(lead, cfg, writer, hasShot, opts.logDir ?? os.tmpdir());
  const to = lead.email ?? lead.audit?.emailsFound[0] ?? "";
  if (!lead.email && lead.audit?.emailsFound[0]) {
    lead.email = lead.audit.emailsFound[0];
    lead.emailSource = "their-website";
  }
  const now = new Date().toISOString();
  const draft: EmailDraft = { to, ...content, writer, createdAt: now, updatedAt: now, lintWarnings: [] };
  draft.lintWarnings = lintEmail(draft, lead, cfg);
  lead.draft = draft;
  if (!["sent", "unsubscribed", "skipped"].includes(lead.status)) lead.status = "drafted";
  return lead;
}

/** Edit a draft. Any change to recipient, subject or body revokes approval. */
export function editDraft(lead: Lead, cfg: Config, patch: Partial<Pick<EmailDraft, "to" | "subject" | "body">>): Lead {
  if (!lead.draft) throw new Error("No draft to edit.");
  const d = { ...lead.draft, ...patch, updatedAt: new Date().toISOString() };
  if (d.approvedHash && d.approvedHash !== draftHash(d)) {
    delete d.approvedAt;
    delete d.approvedHash;
    if (lead.status === "approved") lead.status = "drafted";
  }
  if (patch.to !== undefined && patch.to !== lead.email) {
    lead.email = patch.to;
    lead.emailSource = "manual";
  }
  d.lintWarnings = lintEmail(d, lead, cfg);
  lead.draft = d;
  return lead;
}

export function approveDraft(lead: Lead, cfg: Config): Lead {
  if (!lead.draft) throw new Error("No draft to approve.");
  const problems = lintEmail(lead.draft, lead, cfg).filter((w) => /required|deceptive|recipient|placeholder|relationship/i.test(w));
  if (problems.length) throw new Error(`Fix these before approving:\n- ${problems.join("\n- ")}`);
  lead.draft.approvedAt = new Date().toISOString();
  lead.draft.approvedHash = draftHash(lead.draft);
  lead.status = "approved";
  return lead;
}

async function agentWrittenEmail(lead: Lead, cfg: Config, writer: string, hasShot: boolean, logDir: string) {
  const base = composeTemplateEmail(lead, cfg, hasShot);
  const spec = resolveAgent(writer, cfg.agent.custom);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "upsite-email-"));
  const link = previewLink(lead, cfg);
  fs.writeFileSync(
    path.join(dir, "BRIEF.md"),
    `# Write a cold email

Write a short, warm, specific cold email from ${cfg.sender.name || "a local web designer"}${cfg.sender.company ? ` (${cfg.sender.company})` : ""}
to ${lead.name}, a ${lead.category}${lead.city ? ` in ${lead.city}` : ""}. We built them a new website concept for free.

What we observed about their current web presence (use the most important one, in plain words):
${(lead.audit?.issues ?? []).slice(0, 3).map((i) => `- ${i.label}: ${i.detail}`).join("\n") || "- No website"}

${link ? `Preview link (include it once, on its own line): ${link}` : hasShot ? "A screenshot of the new site will be attached." : "No link yet — offer to send it."}
Offer: get it live on their own domain ${cfg.offer.turnaround || "this week"}${cfg.offer.price ? ` for ${cfg.offer.price}` : ""}.

Rules: under 120 words. Plain text. No hype, no exclamation marks, no invented facts, stats or compliments.
Lead with the specific thing you noticed. One clear, low-effort call to action (reply "yes").
No fake familiarity, no "Re:"/"Fwd:", no "following up". Don't add a signature or footer — we add those.
Subject: lowercase-style, under 45 characters, specific to them.

Here's a baseline to beat:
Subject: ${base.subject}
${base.body.split("\n\nThanks,")[0]}

Write the result to ./email.json as {"subject": string, "subjectAlternatives": [string, string], "body": string}. Then stop.
`,
  );
  const log = path.join(logDir, `${lead.id}-email-${Date.now()}.log`);
  const r = await runAgent(spec, { cwd: dir, prompt: "Read BRIEF.md in this folder and do exactly what it says.", briefFile: path.join(dir, "BRIEF.md"), timeoutMs: 5 * 60_000, logFile: log });
  const out = path.join(dir, "email.json");
  if (!fs.existsSync(out)) throw new Error(`${spec.label} didn't write email.json (exit ${r.code}). See ${log}`);
  const j = JSON.parse(fs.readFileSync(out, "utf8"));
  fs.rmSync(dir, { recursive: true, force: true });
  const body = `${String(j.body).trim()}\n\nThanks,\n${signature(cfg)}\n\n${complianceFooter(lead, cfg)}`;
  return { subject: String(j.subject).trim(), subjectAlternatives: (j.subjectAlternatives ?? []).map(String).slice(0, 3), body };
}
