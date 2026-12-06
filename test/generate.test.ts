import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { generateSite } from "../src/generate/index.js";
import { buildSiteBrief } from "../src/generate/brief.js";
import { hoursRows, renderTemplateSite } from "../src/generate/template.js";
import { AGENTS } from "../src/generate/agents.js";
import { auditLead } from "../src/audit/audit.js";
import type { Lead } from "../src/types.js";
import { newStore, tmpDir } from "./helpers.js";

function lead(over: Partial<Lead> = {}): Lead {
  return { id: "x-1", name: "Kowalski Plumbing & Heating", category: "plumber", city: "Springfield", address: "1 Rd", phone: "(555) 010-3344", openingHours: "Mo-Fr 07:00-18:00; Sa off", source: "sample", sourceRef: "", sourceAttribution: "sample", createdAt: "", updatedAt: "", status: "audited", ...over } as Lead;
}

test("template site is mobile-ready, conversion-focused and marked as a concept", async () => {
  const { cfg } = newStore();
  const html = renderTemplateSite(lead(), cfg);
  assert.match(html, /name="viewport" content="width=device-width/);
  assert.match(html, /href="tel:5550103344"/);
  assert.match(html, /"@type":"Plumber"/);
  assert.match(html, /name="robots" content="noindex"/);
  assert.match(html, /not the official website of Kowalski Plumbing &amp; Heating/);
  assert.match(html, /google\.com\/maps\/search/);
  assert.ok(!/<img/i.test(html), "no stock photos");
  // Our own audit should find nothing serious about the site we generate.
  const a = await auditOfHtml(html);
  assert.ok(a.score < 40, `score ${a.score}: ${a.issues.map((i) => i.id)}`);
});

test("template escapes hostile business names", () => {
  const { cfg } = newStore();
  const html = renderTemplateSite(lead({ name: `<script>alert(1)</script>"Bad"` }), cfg);
  assert.ok(!html.includes("<script>alert(1)"));
  assert.ok(!/"name":"<script/.test(html));
});

test("opening hours are made readable", () => {
  assert.deepEqual(hoursRows("Mo-Fr 07:00-18:00; Sa off"), [["Mon–Fri", "07:00–18:00"], ["Sat", "Closed"]]);
  assert.deepEqual(hoursRows("Monday: 9 AM – 5 PM"), [["Monday", "9 AM – 5 PM"]]);
});

test("site brief forbids invented facts and lists only known facts", () => {
  const { cfg } = newStore();
  const b = buildSiteBrief(lead({ email: "private@x.example", emailSource: "manual" }), cfg);
  assert.match(b, /Never invent facts/);
  assert.match(b, /Kowalski Plumbing/);
  assert.ok(!b.includes("private@x.example"), "manually-entered emails are not published on the site");
  assert.match(b, /Concept preview by Test Studio/);
});

test("built-in adapters never ask for blanket bypass flags", () => {
  const all = JSON.stringify(AGENTS);
  assert.ok(!/dangerously|yolo|bypass/i.test(all), all);
});

test("generate drives a coding agent CLI and enforces notice + noindex on its output", async () => {
  const { store, cfg } = newStore();
  const bin = tmpDir("fake-agent-");
  // A stand-in for `claude`: checks it was given the brief, then writes a bare page.
  fs.writeFileSync(
    path.join(bin, "claude"),
    `#!/usr/bin/env node
const fs=require("fs");
if(!fs.readFileSync("BRIEF.md","utf8").includes("Never invent facts")) process.exit(3);
fs.writeFileSync("args.json", JSON.stringify(process.argv.slice(2)));
fs.writeFileSync("index.html","<html><head><title>K</title></head><body><h1>Kowalski Plumbing</h1></body></html>");
console.log("built it");`,
    { mode: 0o755 },
  );
  const oldPath = process.env.PATH;
  process.env.PATH = `${bin}${path.delimiter}${oldPath}`;
  try {
    const [l] = store.upsertLeads([{ ...lead(), id: undefined } as any]).added;
    const out = await generateSite(store, l, cfg, { agent: "claude", screenshot: false });
    const html = fs.readFileSync(path.join(out.site!.dir, "index.html"), "utf8");
    assert.match(html, /name="robots" content="noindex"/);
    assert.match(html, /name="viewport"/);
    assert.match(html, /data-upsite-notice/);
    assert.ok(out.site!.warnings.some((w) => /tap-to-call/.test(w)));
    assert.ok(!fs.existsSync(path.join(out.site!.dir, "BRIEF.md")), "brief moved out of the site");
    const args = JSON.parse(fs.readFileSync(path.join(out.site!.dir, "args.json"), "utf8"));
    assert.deepEqual(args.slice(2), ["--permission-mode", "acceptEdits", "--allowedTools", "Read,Write,Edit,Glob,Grep"]);
    assert.equal(out.status, "generated");
  } finally {
    process.env.PATH = oldPath;
  }
});

test("a missing agent gives a clear error", async () => {
  const { store, cfg } = newStore();
  cfg.agent.custom = { ghost: { command: "definitely-not-installed-xyz", args: ["{prompt}"] } };
  const [l] = store.upsertLeads([{ ...lead(), id: undefined } as any]).added;
  await assert.rejects(generateSite(store, l, cfg, { agent: "ghost", screenshot: false }), /isn't installed/);
});

async function auditOfHtml(html: string) {
  const http = await import("node:http");
  const srv = http.createServer((_, res) => res.end(html));
  await new Promise<void>((r) => srv.listen(0, "127.0.0.1", () => r()));
  try {
    const a = await auditLead({ name: "K", category: "plumber", phone: "1", website: `http://127.0.0.1:${(srv.address() as any).port}/` }, { respectRobots: false });
    a.issues = a.issues.filter((i) => i.id !== "no-https"); // localhost can't do HTTPS
    a.score = a.issues.reduce((s, i) => s + i.weight, 0);
    return a;
  } finally {
    srv.close();
  }
}
