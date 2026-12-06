"use client";

import { useEffect, useRef } from "react";
import { cssVar, useAnimationLoop } from "./use-animation";

/**
 * A glyph grid drawn on a canvas with real monospace characters.
 *
 * `paint(grid, t)` fills `grid.chars` (one character per cell) and
 * `grid.ink` (an index into `palette`, or -1 for nothing) every frame.
 * Rows are drawn as one string per palette colour, so even a full-bleed
 * grid costs a few hundred fillText calls per frame.
 */
const MONO = `"JetBrains Mono Variable", ui-monospace, Menlo, monospace`;

export type Grid = {
  cols: number;
  rows: number;
  chars: string[];
  ink: Int8Array;
  set: (x: number, y: number, ch: string, ink: number) => void;
};

export function AsciiCanvas({
  paint,
  palette,
  fontSize = 12,
  lineHeight = 1.25,
  fps = 24,
  className = "",
  label,
}: {
  paint: (grid: Grid, t: number) => void;
  /** CSS colours; "var(--x)" and "--x" resolve against :root. Alpha via color-mix is fine. */
  palette: string[];
  fontSize?: number;
  lineHeight?: number;
  fps?: number;
  className?: string;
  /** If set, the canvas is exposed to assistive tech as an image with this label. */
  label?: string;
}) {
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const grid = useRef<Grid | null>(null);
  const metrics = useRef({ cw: 7, lh: 15, dpr: 1 });

  useEffect(() => {
    const el = wrap.current;
    const c = canvas.current;
    if (!el || !c) return;
    const ro = new ResizeObserver(() => {
      const r = el.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      c.width = Math.round(r.width * dpr);
      c.height = Math.round(r.height * dpr);
      const ctx = c.getContext("2d")!;
      ctx.font = `${fontSize * dpr}px ${MONO}`;
      const cw = ctx.measureText("M").width;
      const lh = fontSize * lineHeight * dpr;
      metrics.current = { cw, lh, dpr };
      const cols = Math.max(1, Math.floor(c.width / cw));
      const rows = Math.max(1, Math.floor(c.height / lh));
      const chars = new Array<string>(cols * rows).fill(" ");
      const ink = new Int8Array(cols * rows).fill(-1);
      grid.current = {
        cols,
        rows,
        chars,
        ink,
        set(x, y, ch, i) {
          if (x < 0 || y < 0 || x >= cols || y >= rows) return;
          chars[y * cols + x] = ch;
          ink[y * cols + x] = i;
        },
      };
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [fontSize, lineHeight]);

  useAnimationLoop(
    wrap,
    (t) => {
      const g = grid.current;
      const c = canvas.current;
      if (!g || !c) return;
      g.chars.fill(" ");
      g.ink.fill(-1);
      paint(g, t);

      const ctx = c.getContext("2d")!;
      const { cw, lh, dpr } = metrics.current;
      ctx.clearRect(0, 0, c.width, c.height);
      ctx.font = `${fontSize * dpr}px ${MONO}`;
      ctx.textBaseline = "top";
      const colors = palette.map((p) => (p.startsWith("--") ? cssVar(p) : p));
      const offsetX = (c.width - g.cols * cw) / 2;
      const line: string[] = new Array(g.cols);
      for (let pi = 0; pi < colors.length; pi++) {
        ctx.fillStyle = colors[pi];
        for (let y = 0; y < g.rows; y++) {
          let any = false;
          for (let x = 0; x < g.cols; x++) {
            const i = y * g.cols + x;
            if (g.ink[i] === pi) {
              line[x] = g.chars[i];
              any = true;
            } else line[x] = " ";
          }
          if (any) ctx.fillText(line.join(""), offsetX, y * lh);
        }
      }
    },
    { fps },
  );

  return (
    <div ref={wrap} className={`pointer-events-none ${className}`} {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })}>
      <canvas ref={canvas} className="block h-full w-full" />
    </div>
  );
}

/* ---------- small helpers for painters ---------- */

export function hash2(x: number, y: number) {
  let h = (x * 374761393 + y * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}

export function noise2(x: number, y: number) {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const u = xf * xf * (3 - 2 * xf);
  const v = yf * yf * (3 - 2 * yf);
  const a = hash2(xi, yi);
  const b = hash2(xi + 1, yi);
  const c = hash2(xi, yi + 1);
  const d = hash2(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

export function fbm2(x: number, y: number, octaves = 3) {
  let v = 0;
  let a = 0.5;
  for (let i = 0; i < octaves; i++) {
    v += a * noise2(x, y);
    x = x * 2.03 + 1.7;
    y = y * 2.03 + 9.2;
    a *= 0.5;
  }
  return v;
}

export const RAMP = " .,:;-=+*#%@";
export function rampChar(tone: number, ramp = RAMP) {
  const i = Math.max(0, Math.min(ramp.length - 1, Math.floor(tone * ramp.length)));
  return ramp[i];
}
