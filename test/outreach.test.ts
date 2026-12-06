import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { auditLead } from "../src/audit/audit.js";
import { approveDraft, composeTemplateEmail, draftEmail, editDraft, lintEmail } from "../src/outreach/compose.js";
import * as send from "../src/outreach/send.js";
import type { Lead } from "../src/types.js";
import { newStore } from "./helpers.js";

async function readyLead(store: ReturnType<typeof newStore>["store"], cfg: any, over: Partial<Lead> = {}) {
  const [l] = store.upsertLeads([
    { name: "Rosa's Taqueria", category: "restaurant", city: "Springfield", email: "hola@rosas.example", emailSource: "listing", source: "sample", sourceRef: Math.random().toString(), sourceAttribution: "", ...over } as any,
  ]).added;
  l.audit = await auditLead(l);
  return store.saveLead(await draftEmail(l, cfg));
}

test("template email is short, specific and compliant", async () => {
  const { store, cfg } = newStore();
  const l = await readyLead(store, cfg);
  const d = l.draft!;
  assert.equal(d.to, "hola@rosas.example");
  assert.match(d.subject, /Rosa's Taqueria/);
  assert.match(d.body, /no website/);
  assert.ok(d.body.includes(cfg.sender.physicalAddress), "postal address");
  assert.match(d.body, /unsubscribe/i);
  assert.ok(d.body.split(/\s+/).length < 170, "short");
  assert.deepEqual(d.lintWarnings, []);
});

test("angles match the main problem", () => {
  const { cfg } = newStore();
  const base = { id: "x", name: "Bright Smile", category: "dentist", city: "Springfield", website: "http://bright.example/", source: "sample", sourceRef: "", sourceAttribution: "", createdAt: "", updatedAt: "", status: "audited" } as Lead;
  const mk = (id: string) => ({ ...base, audit: { issues: [{ id, severity: "high", weight: 30, label: "", detail: "", pitch: "p" }] } as any });
  assert.match(composeTemplateEmail(mk("no-viewport"), cfg, false).body, /pinch and zoom/);
  assert.match(composeTemplateEmail(mk("no-https"), cfg, false).body, /Not secure/);
  assert.match(composeTemplateEmail(mk("parked"), cfg, false).body, /placeholder/);
  cfg.outreach.previewBaseUrl = "https://previews.example.com/";
  const withLink = composeTemplateEmail({ ...mk("no-viewport"), site: { dir: "", agent: "t", generatedAt: "", durationMs: 0, warnings: [] } }, cfg, false);
  assert.match(withLink.body, /https:\/\/previews\.example\.com\/x\//);
});

test("lint catches deceptive subjects and missing compliance bits", () => {
  const { cfg } = newStore();
  const lead = { emailSource: "listing" } as Lead;
  const w = lintEmail({ to: "a@b.example", subject: "Re: your invoice!", body: "hello" }, lead, cfg);
  assert.ok(w.some((x) => /deceptive/.test(x)));
  assert.ok(w.some((x) => /postal address/.test(x)));
  assert.ok(w.some((x) => /unsubscribe/.test(x)));
  assert.ok(w.some((x) => /Exclamation/.test(x)));
});

test("approval refuses non-compliant drafts", async () => {
  const { store, cfg } = newStore();
  const l = await readyLead(store, cfg);
  editDraft(l, cfg, { body: "Hi, buy a site." });
  assert.throws(() => approveDraft(l, cfg), /Fix these before approving/);
});

test("nothing can be sent without approval, and editing revokes approval", async () => {
  const { store, cfg } = newStore();
  const l = await readyLead(store, cfg);
  assert.throws(() => send.checkSendable(store, l, cfg), /hasn't been approved/);
  approveDraft(l, cfg);
  send.checkSendable(store, l, cfg); // passes
  editDraft(l, cfg, { subject: "a different subject" });
  assert.equal(l.draft!.approvedAt, undefined);
  assert.equal(l.status, "drafted");
  assert.throws(() => send.checkSendable(store, l, cfg), /hasn't been approved/);
});

test("a hash mismatch after approval blocks the send", async () => {
  const { store, cfg } = newStore();
  const l = approveDraft(await readyLead(store, cfg), cfg);
  l.draft!.body += "\nsneaky extra line";
  assert.throws(() => send.checkSendable(store, l, cfg), /changed after you approved/);
});

test("eml export writes one message with List-Unsubscribe and logs it", async () => {
  const { store, cfg } = newStore();
  const l = store.saveLead(approveDraft(await readyLead(store, cfg), cfg));
  const rec = await send.sendOne(store, l, cfg, { transport: "eml" });
  const eml = fs.readFileSync(rec.file!, "utf8");
  assert.match(eml, /^To: hola@rosas\.example/m);
  assert.match(eml, /^List-Unsubscribe: <mailto:me@studio\.example\?subject=unsubscribe>/m);
  assert.match(eml, /^Reply-To: me@studio\.example/m);
  assert.equal(store.getLead(l.id)!.status, "sent");
  assert.equal(store.sendsToday().length, 1);
  // A second send to the same address is refused.
  assert.throws(() => send.checkSendable(store, store.getLead(l.id)!, cfg), /already emailed/);
});

test("daily cap, spacing and do-not-contact list are enforced", async () => {
  const { store, cfg } = newStore();
  cfg.outreach.dailyCap = 1;
  const a = store.saveLead(approveDraft(await readyLead(store, cfg, { name: "A Co", email: "a@a.example" }), cfg));
  const b = store.saveLead(approveDraft(await readyLead(store, cfg, { name: "B Co", email: "b@b.example" }), cfg));
  await send.sendOne(store, a, cfg, { transport: "eml" });
  assert.throws(() => send.checkSendable(store, b, cfg), /Daily limit reached/);
  cfg.outreach.dailyCap = 10;
  cfg.outreach.minSecondsBetweenSends = 600;
  assert.throws(() => send.checkSendable(store, b, cfg), /Wait \d+s/);
  cfg.outreach.minSecondsBetweenSends = 0;
  store.suppress("b.example");
  assert.throws(() => send.checkSendable(store, b, cfg), /do-not-contact/);
});

test("sending is blocked until sender details are complete", async () => {
  const { store, cfg } = newStore();
  const l = approveDraft(await readyLead(store, cfg), cfg);
  cfg.sender.physicalAddress = "";
  assert.throws(() => send.checkSendable(store, l, cfg), /sender details/);
});

test("there is no bulk-send function", () => {
  const names = Object.keys(send);
  assert.ok(!names.some((n) => /all|bulk|batch|many/i.test(n)), names.join(","));
});

test("SMTP needs explicit env configuration", () => {
  delete process.env.UPSITE_SMTP_HOST;
  assert.throws(() => send.smtpFromEnv(), /SMTP isn't set up/);
});
