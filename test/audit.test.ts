import { test } from "node:test";
import assert from "node:assert/strict";
import { analyzeHtml, auditLead } from "../src/audit/audit.js";
import { isAllowed } from "../src/audit/robots.js";
import { serve } from "./helpers.js";

const ids = (a: { issues: { id: string }[] }) => a.issues.map((i) => i.id);

test("no website is a 100-point lead", async () => {
  const a = await auditLead({ name: "Rosa's", category: "restaurant" });
  assert.equal(a.score, 100);
  assert.equal(a.grade, "hot");
  assert.deepEqual(ids(a), ["no-website"]);
});

test("a Facebook page counts as no real website, without fetching it", async () => {
  const a = await auditLead({ name: "K", category: "plumber", website: "https://www.facebook.com/kplumbing" });
  assert.deepEqual(ids(a), ["social-only"]);
});

test("dated, desktop-only site is flagged with specific reasons", async () => {
  const s = await serve({
    "/robots.txt": { body: "User-agent: *\nDisallow:\n", type: "text/plain" },
    "/": { body: `<html><head><title>Old</title></head><body><font>hi</font><center>x</center><a href="mailto:Owner@Shop.example">mail</a> © 2012</body></html>` },
  });
  try {
    const a = await auditLead({ name: "Shop", category: "retail", website: s.base + "/", phone: "555" }, { nowYear: 2026 });
    const got = ids(a);
    for (const id of ["no-https", "no-viewport", "old-tech", "outdated", "no-tel", "no-contact", "no-description", "no-schema"]) assert.ok(got.includes(id), id);
    assert.equal(a.copyrightYear, 2012);
    assert.deepEqual(a.emailsFound, ["owner@shop.example"]);
    assert.equal(a.grade, "hot");
  } finally {
    await s.close();
  }
});

test("a good modern site scores low", async () => {
  const s = await serve({
    "/": {
      body: `<!doctype html><html><head><meta name="viewport" content="width=device-width, initial-scale=1"><title>Good</title><meta name="description" content="d"><script type="application/ld+json">{"@type":"LocalBusiness"}</script></head><body><a href="tel:+1555">Call</a><form></form>© 2026</body></html>`,
    },
  });
  try {
    const a = await auditLead({ name: "Good", category: "retail", website: s.base + "/", phone: "555" }, { nowYear: 2026 });
    assert.deepEqual(ids(a), ["no-https"]); // localhost fixture is plain HTTP
    assert.equal(a.grade, "cold");
  } finally {
    await s.close();
  }
});

test("parked domains, error pages and dead hosts are detected", async () => {
  const s = await serve({
    "/parked": { body: "<html><title>x</title>This domain may be for sale. Buy this domain.</html>" },
    "/err": { status: 503, body: "down" },
  });
  try {
    assert.deepEqual(ids(await auditLead({ name: "P", category: "cafe", website: s.base + "/parked" })), ["parked"]);
    const e = await auditLead({ name: "E", category: "cafe", website: s.base + "/err" });
    assert.deepEqual(ids(e), ["http-error"]);
    assert.equal(e.httpStatus, 503);
  } finally {
    await s.close();
  }
  const dead = await auditLead({ name: "D", category: "cafe", website: "http://127.0.0.1:1/" }, { timeoutMs: 3000 });
  assert.deepEqual(ids(dead), ["unreachable"]);
});

test("robots.txt that disallows us is respected: homepage is never requested", async () => {
  const s = await serve({ "/robots.txt": { body: "User-agent: *\nDisallow: /\n", type: "text/plain" }, "/": { body: "<html></html>" } });
  try {
    const a = await auditLead({ name: "R", category: "cafe", website: s.base + "/" });
    assert.equal(a.robotsBlocked, true);
    assert.deepEqual(s.hits, ["/robots.txt"]);
  } finally {
    await s.close();
  }
});

test("slow sites are flagged", async () => {
  const s = await serve({ "/": { body: "<html><title>t</title></html>", delayMs: 3100 } });
  try {
    const a = await auditLead({ name: "S", category: "cafe", website: s.base + "/" }, { respectRobots: false });
    assert.ok(ids(a).includes("slow"));
  } finally {
    await s.close();
  }
});

test("robots matcher handles groups, wildcards and longest match", () => {
  const txt = "User-agent: googlebot\nDisallow: /\n\nUser-agent: *\nDisallow: /private\nAllow: /private/ok\nDisallow: /*.pdf$\n";
  assert.equal(isAllowed(txt, "/"), true);
  assert.equal(isAllowed(txt, "/private/x"), false);
  assert.equal(isAllowed(txt, "/private/ok/page"), true);
  assert.equal(isAllowed(txt, "/files/a.pdf"), false);
  assert.equal(isAllowed("User-agent: upsite\nDisallow: /\n", "/"), false);
});

test("analyzeHtml ignores image filenames and placeholder emails", () => {
  const h = analyzeHtml('<img src="logo@2x.png"> contact@example.com real@bakery.example');
  assert.deepEqual(h.emailsFound, ["real@bakery.example"]);
});
