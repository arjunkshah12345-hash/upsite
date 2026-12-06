import fs from "node:fs";
import path from "node:path";
import nodemailer from "nodemailer";
import { senderProblems, type Config } from "../config.js";
import type { Store } from "../store.js";
import type { Lead, SendRecord } from "../types.js";
import { draftHash } from "./compose.js";

export class SendBlocked extends Error {}

/**
 * Every check that must pass before ONE approved email goes out.
 * There is deliberately no batch-send function anywhere in this codebase.
 */
export function checkSendable(store: Store, lead: Lead, cfg: Config, now = new Date()): void {
  const d = lead.draft;
  if (!d) throw new SendBlocked("There's no draft for this business yet.");
  if (!d.approvedAt || !d.approvedHash) throw new SendBlocked("This draft hasn't been approved. Review it and approve it first.");
  if (d.approvedHash !== draftHash(d)) throw new SendBlocked("The draft changed after you approved it. Review and approve it again.");
  if (lead.status === "unsubscribed" || store.isSuppressed(d.to)) throw new SendBlocked(`${d.to} is on your do-not-contact list.`);
  if (lead.status === "sent" || store.getSends().some((s) => s.to.toLowerCase() === d.to.toLowerCase()))
    throw new SendBlocked(`You've already emailed ${d.to}. Upsite sends one message per business, no automated follow-ups.`);
  const sp = senderProblems(cfg);
  if (sp.length) throw new SendBlocked(`Finish your sender details in upsite.config.json first: ${sp.join("; ")}.`);
  if (!d.body.includes(cfg.sender.physicalAddress.trim())) throw new SendBlocked("The email is missing your postal address.");
  if (!/unsubscribe/i.test(d.body)) throw new SendBlocked("The email is missing an unsubscribe line.");
  const today = store.sendsToday(now);
  if (today.length >= cfg.outreach.dailyCap)
    throw new SendBlocked(`Daily limit reached (${today.length}/${cfg.outreach.dailyCap}). Try again tomorrow.`);
  const last = store.getSends().at(-1);
  if (last) {
    const wait = cfg.outreach.minSecondsBetweenSends - (now.getTime() - new Date(last.at).getTime()) / 1000;
    if (wait > 0) throw new SendBlocked(`Wait ${Math.ceil(wait)}s before the next send — spacing emails out protects your sender reputation.`);
  }
}

function buildMessage(lead: Lead, cfg: Config) {
  const d = lead.draft!;
  const replyTo = cfg.sender.replyTo?.trim() || cfg.sender.email;
  const unsub = [`<mailto:${replyTo}?subject=unsubscribe>`];
  if (cfg.outreach.unsubscribeUrl?.trim()) unsub.push(`<${cfg.outreach.unsubscribeUrl.trim()}>`);
  const attachments =
    lead.site?.screenshot && fs.existsSync(lead.site.screenshot)
      ? [{ filename: `${lead.id}-new-site.png`, path: lead.site.screenshot, contentType: "image/png" }]
      : [];
  return {
    from: { name: cfg.sender.name, address: cfg.sender.email },
    replyTo,
    to: d.to,
    subject: d.subject,
    text: d.body,
    attachments,
    headers: {
      "List-Unsubscribe": unsub.join(", "),
      ...(cfg.outreach.unsubscribeUrl?.trim() ? { "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" } : {}),
    },
  };
}

export function smtpFromEnv() {
  const host = process.env.UPSITE_SMTP_HOST;
  const user = process.env.UPSITE_SMTP_USER;
  const pass = process.env.UPSITE_SMTP_PASS;
  if (!host || !user || !pass)
    throw new SendBlocked("SMTP isn't set up. Set UPSITE_SMTP_HOST, UPSITE_SMTP_USER and UPSITE_SMTP_PASS (see README), or use transport \"eml\".");
  const port = Number(process.env.UPSITE_SMTP_PORT ?? 587);
  return nodemailer.createTransport({ host, port, secure: process.env.UPSITE_SMTP_SECURE ? process.env.UPSITE_SMTP_SECURE === "true" : port === 465, auth: { user, pass } });
}

/** Send (smtp) or export (eml) ONE approved draft after every check passes. */
export async function sendOne(store: Store, lead: Lead, cfg: Config, opts: { transport?: "eml" | "smtp"; now?: Date } = {}): Promise<SendRecord> {
  const now = opts.now ?? new Date();
  checkSendable(store, lead, cfg, now);
  const transport = opts.transport ?? cfg.outreach.transport;
  const msg = buildMessage(lead, cfg);
  const rec: SendRecord = { leadId: lead.id, to: msg.to, subject: msg.subject, transport, at: now.toISOString() };

  if (transport === "smtp") {
    const info = await smtpFromEnv().sendMail(msg);
    rec.messageId = info.messageId;
  } else {
    const t = nodemailer.createTransport({ streamTransport: true, buffer: true, newline: "unix" });
    const info: any = await t.sendMail(msg);
    const file = path.join(store.root, "outbox", `${now.toISOString().replace(/[:.]/g, "-")}-${lead.id}.eml`);
    fs.writeFileSync(file, info.message);
    rec.file = file;
    rec.messageId = info.messageId;
  }
  store.logSend(rec);
  lead.status = "sent";
  lead.sentAt = rec.at;
  store.saveLead(lead);
  return rec;
}
