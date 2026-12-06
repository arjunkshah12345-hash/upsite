import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { DEFAULT_CONFIG, type Config } from "../src/config.js";
import { Store } from "../src/store.js";

export function tmpDir(prefix = "upsite-test-") {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix));
}

export function testConfig(dataDir: string, over: Partial<Config> = {}): Config {
  const cfg: Config = structuredClone(DEFAULT_CONFIG);
  cfg.dataDir = dataDir;
  cfg.sender = { name: "Test Sender", company: "Test Studio", email: "me@studio.example", replyTo: "me@studio.example", physicalAddress: "1 Test Road, Testville, TS 12345" };
  cfg.outreach.minSecondsBetweenSends = 0;
  return Object.assign(cfg, over);
}

export function newStore() {
  const dir = tmpDir();
  return { dir, store: new Store(dir), cfg: testConfig(dir) };
}

export type Route = { status?: number; body: string; delayMs?: number; type?: string };
export async function serve(routes: Record<string, Route>) {
  const hits: string[] = [];
  const server = http.createServer((req, res) => {
    hits.push(req.url ?? "");
    const r = routes[req.url ?? ""];
    if (!r) {
      res.writeHead(404);
      return res.end("nope");
    }
    setTimeout(() => {
      res.writeHead(r.status ?? 200, { "content-type": r.type ?? "text/html" });
      res.end(r.body);
    }, r.delayMs ?? 0);
  });
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", () => r()));
  const base = `http://127.0.0.1:${(server.address() as any).port}`;
  return { base, hits, close: () => new Promise<void>((r) => server.close(() => r())) };
}
