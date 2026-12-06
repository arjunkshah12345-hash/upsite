import { VERSION } from "../version.js";

export function userAgent(contact?: string) {
  return `Upsite/${VERSION} (+https://github.com/upsite-dev/upsite${contact ? `; ${contact}` : ""})`;
}

export interface FetchResult {
  ok: boolean;
  status: number;
  url: string;
  redirected: boolean;
  headers: Headers;
  text: string;
  ms: number;
  bytes: number;
}

export class FetchError extends Error {
  constructor(message: string, public code?: string) {
    super(message);
  }
}

/** fetch() with a timeout, a body size cap and an honest User-Agent. */
export async function fetchText(
  url: string,
  opts: { timeoutMs?: number; maxBytes?: number; headers?: Record<string, string>; method?: string; body?: string; redirect?: RequestRedirect } = {},
): Promise<FetchResult> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), opts.timeoutMs ?? 15000);
  const t0 = Date.now();
  try {
    const res = await fetch(url, {
      method: opts.method ?? "GET",
      body: opts.body,
      redirect: opts.redirect ?? "follow",
      signal: ctrl.signal,
      headers: { "user-agent": userAgent(), accept: "text/html,application/json;q=0.9,*/*;q=0.8", ...opts.headers },
    });
    const max = opts.maxBytes ?? 3_000_000;
    let bytes = 0;
    const chunks: Uint8Array[] = [];
    if (res.body) {
      const reader = res.body.getReader();
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        bytes += value.byteLength;
        if (bytes > max) {
          ctrl.abort();
          break;
        }
        chunks.push(value);
      }
    }
    const text = Buffer.concat(chunks).toString("utf8");
    return { ok: res.ok, status: res.status, url: res.url || url, redirected: res.redirected, headers: res.headers, text, ms: Date.now() - t0, bytes };
  } catch (e: any) {
    const code = e?.cause?.code ?? e?.code ?? (e?.name === "AbortError" ? "TIMEOUT" : undefined);
    throw new FetchError(`${url}: ${e?.cause?.message ?? e?.message ?? e}`, code);
  } finally {
    clearTimeout(timer);
  }
}

export const TLS_ERROR_CODES = new Set([
  "CERT_HAS_EXPIRED",
  "DEPTH_ZERO_SELF_SIGNED_CERT",
  "SELF_SIGNED_CERT_IN_CHAIN",
  "ERR_TLS_CERT_ALTNAME_INVALID",
  "UNABLE_TO_VERIFY_LEAF_SIGNATURE",
  "UNABLE_TO_GET_ISSUER_CERT_LOCALLY",
  "CERT_NOT_YET_VALID",
  "ERR_SSL_WRONG_VERSION_NUMBER",
  "EPROTO",
]);

export const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
