"use client";

import { useEffect, useRef } from "react";

/** True when the visitor asked the OS for less motion. */
export function prefersReducedMotion() {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * Runs `frame(timeSeconds)` on requestAnimationFrame only while `ref` is on
 * screen and the tab is visible. Under reduced motion it draws one still frame.
 * `fps` caps the rate, which keeps glyph and dither layers cheap.
 */
export function useAnimationLoop(
  ref: React.RefObject<Element | null>,
  frame: (t: number) => void,
  { fps = 60, still = 2.5 }: { fps?: number; still?: number } = {},
) {
  const frameRef = useRef(frame);
  frameRef.current = frame;

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (prefersReducedMotion()) {
      frameRef.current(still);
      const ro = new ResizeObserver(() => frameRef.current(still));
      ro.observe(el);
      return () => ro.disconnect();
    }

    let raf = 0;
    let visible = false;
    let last = 0;
    const start = performance.now();
    const step = 1000 / fps;

    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      if (now - last < step) return;
      last = now;
      frameRef.current((now - start) / 1000);
    };
    const play = () => {
      if (!raf && visible && !document.hidden) raf = requestAnimationFrame(tick);
    };
    const pause = () => {
      cancelAnimationFrame(raf);
      raf = 0;
    };

    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) play();
      else pause();
    });
    io.observe(el);
    const onVis = () => (document.hidden ? pause() : play());
    document.addEventListener("visibilitychange", onVis);
    return () => {
      pause();
      io.disconnect();
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [ref, fps, still]);
}

/** Reads a CSS custom property from :root, e.g. cssVar("--accent"). */
export function cssVar(name: string, fallback = "#ffffff") {
  if (typeof window === "undefined") return fallback;
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback;
}

/** "#8b9cff" → [r, g, b] in 0..1 for shaders. */
export function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace("#", "");
  const full = h.length === 3 ? h.split("").map((c) => c + c).join("") : h;
  const n = parseInt(full, 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}
