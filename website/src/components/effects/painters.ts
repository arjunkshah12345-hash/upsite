import { fbm2, hash2, rampChar, type Grid } from "./ascii-canvas";

/* Palette indexes used by the painters below. Pass a palette in this order. */
export const INK = { faint: 0, muted: 1, accent: 2, warm: 3, mint: 4 } as const;

const SIGNS = ["CAFE", "DENTAL", "AUTO", "SALON", "BAKERY", "PLUMBING", "TACOS", "GYM", "FLORIST", "BARBER", "VET", "YOGA"];

type Building = { x: number; w: number; h: number; sign?: string; seed: number; open: boolean };
let cache: { cols: number; rows: number; list: Building[] } | null = null;

function street(cols: number, rows: number): Building[] {
  if (cache && cache.cols === cols && cache.rows === rows) return cache.list;
  const list: Building[] = [];
  let x = 1;
  let i = 0;
  while (x < cols - 4) {
    const seed = hash2(i * 7 + 3, 11);
    const w = 7 + Math.floor(seed * 9);
    const h = Math.max(5, Math.floor(rows * (0.28 + hash2(i, 5) * 0.4)));
    const sign = SIGNS[Math.floor(hash2(i, 9) * SIGNS.length)];
    list.push({ x, w: Math.min(w, cols - x - 1), h, seed, sign: sign.length <= w - 2 ? sign : undefined, open: hash2(i, 13) > 0.45 });
    x += w + (hash2(i, 17) > 0.6 ? 2 : 1);
    i++;
  }
  cache = { cols, rows, list };
  return list;
}

/**
 * A main street of small shops at night, drawn in box glyphs. A scan line
 * sweeps across like an audit; windows it passes flash and the shop sign of
 * any "bad website" business it finds lights up in coral.
 */
export function paintMainStreet(g: Grid, t: number) {
  const { cols, rows } = g;
  const ground = rows - 2;

  // sky
  for (let y = 0; y < ground - 2; y++) {
    for (let x = 0; x < cols; x++) {
      const h = hash2(x, y);
      if (h > 0.985) {
        const tw = Math.sin(t * (1 + h * 3) + h * 40);
        g.set(x, y, tw > 0.6 ? "+" : tw > -0.2 ? "·" : ".", tw > 0.6 ? INK.muted : INK.faint);
      }
    }
  }

  const scan = ((t * 0.09) % 1.25) * cols - cols * 0.1; // sweeps, then pauses off-screen
  for (const b of street(cols, rows)) {
    const top = ground - b.h;
    const scanned = scan > b.x + b.w / 2;
    const near = Math.abs(scan - (b.x + b.w / 2)) < b.w / 2 + 1;
    const flagged = b.seed > 0.5;
    // roof and walls
    g.set(b.x, top, "┌", INK.muted);
    g.set(b.x + b.w - 1, top, "┐", INK.muted);
    for (let x = b.x + 1; x < b.x + b.w - 1; x++) g.set(x, top, "─", INK.muted);
    for (let y = top + 1; y < ground; y++) {
      g.set(b.x, y, "│", INK.faint);
      g.set(b.x + b.w - 1, y, "│", INK.faint);
    }
    // windows
    for (let y = top + 2; y < ground - 3; y += 2) {
      for (let x = b.x + 2; x < b.x + b.w - 2; x += 2) {
        const lit = Math.sin(t * 0.15 + hash2(x, y) * 30) > 0.1;
        if (near) g.set(x, y, "▪", INK.accent);
        else g.set(x, y, lit ? "▪" : "·", lit ? INK.warm : INK.faint);
      }
    }
    // sign + door
    const signY = ground - 2;
    if (b.sign) {
      const sx = b.x + Math.floor((b.w - b.sign.length) / 2);
      const ink = scanned && flagged ? INK.accent : b.open ? INK.warm : INK.muted;
      for (let k = 0; k < b.sign.length; k++) g.set(sx + k, signY, b.sign[k], ink);
    }
    const door = b.x + Math.floor(b.w / 2);
    g.set(door, ground - 1, "▯", INK.faint);
  }

  // scan beam
  const sx = Math.floor(scan);
  if (sx >= 0 && sx < cols) {
    for (let y = 2; y < ground; y++) if (g.ink[y * cols + sx] === -1) g.set(sx, y, y % 2 ? "╎" : " ", INK.accent);
  }

  // street
  for (let x = 0; x < cols; x++) {
    g.set(x, ground, "▀", INK.faint);
    const dash = (x + Math.floor(t * 2)) % 6 < 3;
    g.set(x, ground + 1, dash ? "─" : " ", INK.faint);
  }
}

/** Warped noise in the classic ramp, two inks; a quiet full-bleed texture. */
export function paintNebula(g: Grid, t: number) {
  const { cols, rows } = g;
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const u = x / cols;
      const v = y / rows;
      const n = fbm2(u * 4 + t * 0.03, v * 2.2 - t * 0.02 + fbm2(u * 2, v * 2) * 1.2);
      const fade = Math.sin(Math.PI * v) * (0.4 + 0.6 * Math.sin(Math.PI * u));
      const tone = Math.max(0, (n - 0.35) * 1.9) * fade;
      if (tone < 0.08) continue;
      g.set(x, y, rampChar(tone), tone > 0.55 ? INK.accent : tone > 0.3 ? INK.muted : INK.faint);
    }
  }
}
