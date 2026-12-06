"use client";

import { useEffect, useRef, useState } from "react";
import { prefersReducedMotion } from "./use-animation";

const GLYPHS = "░▒▓█▚▞▖▗▘▝/\\|-+*#=<>";

/**
 * Text that resolves left to right through block glyphs when it scrolls into
 * view. The real text is always in the accessible name, and the width never
 * changes because each character keeps its own monospace cell.
 */
export function ScrambleText({ text, className = "", speed = 28 }: { text: string; className?: string; speed?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [shown, setShown] = useState(text);

  useEffect(() => {
    const el = ref.current;
    if (!el || prefersReducedMotion()) return;
    let raf = 0;
    let started = false;
    const run = () => {
      const start = performance.now();
      const tick = (now: number) => {
        const settled = Math.floor((now - start) / speed);
        let out = "";
        for (let i = 0; i < text.length; i++) {
          if (text[i] === " " || i < settled) out += text[i];
          else out += GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
        }
        setShown(out);
        if (settled < text.length) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    };
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !started) {
        started = true;
        run();
      }
    });
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [text, speed]);

  return (
    <span ref={ref} aria-label={text} className={`font-mono ${className}`}>
      <span aria-hidden>{shown}</span>
    </span>
  );
}
