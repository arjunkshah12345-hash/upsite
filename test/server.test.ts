import { test } from "node:test";
import assert from "node:assert/strict";
import { startServer } from "../src/server/server.js";
import { generateSite } from "../src/generate/index.js";
import { draftEmail, approveDraft } from "../src/outreach/compose.js";
import { auditLead } from "../src/audit/audit.js";
import { newStore } from "./helpers.js";

test("local UI server: token, host check, sandboxed previews, confirmed sends", async () => {
  const { store, cfg } = newStore();
  const [l0] = store.upsertLeads([{ name: "Rosa's", category: "restaurant", email: "hola@rosas.example", emailSource: "listing", source: "sample", sourceRef: "r", sourceAttribution: "" }]).added;
  l0.audit = await auditLead(l0);
  let l = await generateSite(store, l0, cfg, { agent: "template", screenshot: false });
  l = store.saveLead(approveDraft(await draftEmail(l, cfg), cfg));

  const s = await startServer(store, cfg, { port: 0 });
  try {
    const page = await (await fetch(s.url + "/")).text();
    assert.ok(page.includes(s.token), "token embedded in UI");
    assert.equal((await fetch(s.url + "/api/state")).status, 403, "API needs token");
    const H = { "x-upsite-token": s.token, "content-type": "application/json" };
    const st = await (await fetch(s.url + "/api/state", { headers: H })).json();
    assert.equal(st.leads.length, 1);

    // DNS rebinding guard
    const port = new URL(s.url).port;
    const http = await import("node:http");
    const evilStatus = await new Promise<number>((resolve) =>
      http.get({ host: "127.0.0.1", port, path: "/api/state", headers: { ...H, host: `evil.example:${port}` } }, (r) => resolve(r.statusCode ?? 0)),
    );
    assert.equal(evilStatus, 403);

    const prev = await fetch(`${s.url}/preview/${l.id}/`);
    assert.equal(prev.status, 200);
    assert.match(prev.headers.get("content-security-policy") ?? "", /sandbox/);
    const trav = await fetch(`${s.url}/preview/${l.id}/..%2f..%2fsuppression.json`);
    assert.ok([403, 404].includes(trav.status));

    const noConfirm = await fetch(`${s.url}/api/leads/${l.id}/send`, { method: "POST", headers: H, body: "{}" });
    assert.equal(noConfirm.status, 400);
    const ok = await fetch(`${s.url}/api/leads/${l.id}/send`, { method: "POST", headers: H, body: JSON.stringify({ confirmTo: "hola@rosas.example" }) });
    assert.equal(ok.status, 200, await ok.clone().text());
    const again = await fetch(`${s.url}/api/leads/${l.id}/send`, { method: "POST", headers: H, body: JSON.stringify({ confirmTo: "hola@rosas.example" }) });
    assert.equal(again.status, 409);
  } finally {
    s.close();
  }
});
