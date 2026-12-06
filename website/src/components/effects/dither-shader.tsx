"use client";

import { useEffect, useRef } from "react";
import { createProgram, type GLProgram } from "./gl";
import { ditherFragment } from "./shaders";
import { cssVar, hexToRgb, useAnimationLoop } from "./use-animation";

/**
 * An ordered (Bayer 8×8) dither drawn on the GPU at one texel per dot.
 *
 * `field` is GLSL that defines `vec2 field(vec2 uv, float t)`:
 *   uv is 0..1 with y pointing up, `u_aspect` is width / height,
 *   x of the result is the tone (0 = paper, 1 = solid ink),
 *   y mixes between the two inks (0 = ink A, 1 = ink B).
 * The canvas is transparent where the dither leaves paper, so it sits on any surface.
 */
export function DitherShader({
  field,
  inks = ["--accent", "--accent"],
  cell = 3,
  fps = 30,
  className = "",
  style,
}: {
  field: string;
  /** CSS variable names or hex colours for ink A and ink B. */
  inks?: [string, string];
  /** Size of one dither dot in CSS pixels. */
  cell?: number;
  fps?: number;
  className?: string;
  style?: React.CSSProperties;
}) {
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const prog = useRef<GLProgram | null>(null);
  const mouse = useRef<[number, number]>([0.5, 0.5]);

  useEffect(() => {
    const c = canvas.current;
    if (!c) return;
    const p = createProgram(c, ditherFragment(field));
    prog.current = p;
    return () => {
      p?.dispose();
      prog.current = null;
    };
  }, [field]);

  // Keep the canvas at one texel per dot.
  useEffect(() => {
    const el = wrap.current;
    const c = canvas.current;
    if (!el || !c) return;
    const ro = new ResizeObserver(() => {
      const r = el.getBoundingClientRect();
      c.width = Math.max(1, Math.round(r.width / cell));
      c.height = Math.max(1, Math.round(r.height / cell));
    });
    ro.observe(el);
    const onMove = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      mouse.current = [(e.clientX - r.left) / r.width, 1 - (e.clientY - r.top) / r.height];
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      ro.disconnect();
      window.removeEventListener("pointermove", onMove);
    };
  }, [cell]);

  useAnimationLoop(
    wrap,
    (t) => {
      const p = prog.current;
      const c = canvas.current;
      if (!p || !c) return;
      const { gl, uniform } = p;
      const resolve = (v: string) => (v.startsWith("--") ? cssVar(v) : v);
      gl.uniform2f(uniform("u_res"), c.width, c.height);
      gl.uniform1f(uniform("u_time"), t);
      gl.uniform1f(uniform("u_aspect"), c.width / c.height);
      gl.uniform2f(uniform("u_mouse"), mouse.current[0], mouse.current[1]);
      gl.uniform3fv(uniform("u_inkA"), hexToRgb(resolve(inks[0])));
      gl.uniform3fv(uniform("u_inkB"), hexToRgb(resolve(inks[1])));
      p.draw();
    },
    { fps },
  );

  return (
    <div ref={wrap} aria-hidden className={`pointer-events-none ${className}`} style={style}>
      <canvas ref={canvas} className="pixelated block h-full w-full" />
    </div>
  );
}
